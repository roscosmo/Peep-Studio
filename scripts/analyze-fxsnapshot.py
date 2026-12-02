"""Stream Firefox's gzipped CoreDump protobuf into compact, disk-backed tables.

Schema reference: mozilla-firefox/firefox/devtools/shared/heapsnapshot/CoreDump.proto.
This reads a user-supplied snapshot only; outputs must remain inside Studio.
Does not import the heap into Firefox or instantiate project/runtime objects.
"""
import argparse, collections, gzip, json, pathlib, struct, time
from google.protobuf import descriptor_pb2, descriptor_pool, message_factory

ROOT = pathlib.Path(__file__).resolve().parents[1]

def schema():
    f = descriptor_pb2.FileDescriptorProto(name="fx_core_dump_analysis.proto", package="fx", syntax="proto2")
    def msg(name, fields):
        m = f.message_type.add(name=name)
        for number, name, kind, repeated in fields:
            fld = m.field.add(number=number, name=name, label=3 if repeated else 1)
            if isinstance(kind, str): fld.type=11; fld.type_name=".fx."+kind
            else: fld.type=kind
    # protobuf scalar codes: uint64=4, uint32=13, bytes=12, bool=8.
    msg("Metadata", [(1,"timeStamp",4,False)])
    msg("Edge", [(1,"referent",4,False),(2,"name",12,False),(3,"nameRef",4,False)])
    msg("Frame", [(1,"data","FrameData",False),(2,"ref",4,False)])
    msg("FrameData", [(1,"id",4,False),(2,"parent","Frame",False),(3,"line",13,False),(4,"column",13,False),(5,"source",12,False),(6,"sourceRef",4,False),(7,"functionDisplayName",12,False),(8,"functionDisplayNameRef",4,False),(9,"isSystem",8,False),(10,"isSelfHosted",8,False)])
    msg("Node", [(1,"id",4,False),(2,"typeName",12,False),(3,"typeNameRef",4,False),(4,"size",4,False),(5,"edges","Edge",True),(6,"allocationStack","Frame",False),(7,"jsObjectClassName",12,False),(8,"jsObjectClassNameRef",4,False),(9,"coarseType",13,False),(10,"scriptFilename",12,False),(11,"scriptFilenameRef",4,False),(12,"descriptiveTypeName",12,False),(13,"descriptiveTypeNameRef",4,False)])
    pool=descriptor_pool.DescriptorPool(); pool.Add(f)
    return {name:message_factory.GetMessageClass(pool.FindMessageTypeByName("fx."+name)) for name in ["Node","Metadata"]}

def varint(stream):
    value=shift=0
    while True:
        b=stream.read(1)
        if not b:
            if shift: raise ValueError("Truncated message length")
            return None
        value |= (b[0]&127)<<shift
        if b[0]<128: return value
        shift+=7
        if shift>35: raise ValueError("Invalid message length")

def census(source, output, limit=None):
    types=schema(); two=[]; one=[]; strings=[""]; counts=collections.Counter(); sizes=collections.Counter(); roots=collections.Counter(); sources=collections.Counter(); large=[]
    # IDs stay as uint64. String IDs refer to this analysis's combined table.
    node_record=struct.Struct("<QQIIIIQI")  # id, shallow size, type/class/file/description, first edge, edge count
    edge_record=struct.Struct("<QQI")      # source id, target id, edge-name string id
    def intern(obj, field, ref, table, encoding):
        if obj.HasField(field):
            text=getattr(obj,field).decode(encoding,errors="replace"); idx=len(strings);strings.append(text);table.append(idx);return idx
        if obj.HasField(ref): return table[getattr(obj,ref)]
        return 0
    frame_count=0
    def frame(value):
        nonlocal frame_count
        if not value.HasField("data"): return
        d=value.data;frame_count+=1
        intern(d,"source","sourceRef",two,"utf-16-le")
        intern(d,"functionDisplayName","functionDisplayNameRef",two,"utf-16-le")
        if d.HasField("parent"):frame(d.parent)
    nodes=edges=total=0; start=time.monotonic(); output.mkdir(parents=True,exist_ok=True)
    with gzip.open(source,"rb") as stream, (output/"nodes.bin").open("wb",buffering=8*1024*1024) as nf, (output/"edges.bin").open("wb",buffering=8*1024*1024) as ef:
        n=varint(stream);metadata=types["Metadata"]();metadata.ParseFromString(stream.read(n));root_id=None
        while (n:=varint(stream)) is not None:
            raw=stream.read(n)
            if len(raw)!=n:raise ValueError("Truncated node")
            obj=types["Node"]();obj.ParseFromString(raw);raw=None
            if root_id is None:root_id=obj.id
            typ=intern(obj,"typeName","typeNameRef",two,"utf-16-le"); first=edges
            for e in obj.edges:
                name=intern(e,"name","nameRef",two,"utf-16-le")
                ef.write(edge_record.pack(obj.id,e.referent,name));edges+=1
                if nodes==0:roots[strings[name]]+=1
            if obj.HasField("allocationStack"):frame(obj.allocationStack)
            cls=intern(obj,"jsObjectClassName","jsObjectClassNameRef",one,"utf-8")
            filename=intern(obj,"scriptFilename","scriptFilenameRef",one,"utf-8")
            desc=intern(obj,"descriptiveTypeName","descriptiveTypeNameRef",two,"utf-16-le")
            nf.write(node_record.pack(obj.id,obj.size,typ,cls,filename,desc,first,len(obj.edges)))
            key=(strings[typ],strings[cls]);counts[key]+=1;sizes[key]+=obj.size;total+=obj.size;nodes+=1
            if filename:sources[strings[filename]]+=1
            if obj.size>=1024*1024:large.append((obj.size,obj.id,typ,cls,filename,desc,len(obj.edges)))
            if nodes==1 or nodes%1000000==0:
                print(json.dumps({"nodes":nodes,"edges":edges,"shallowMiB":round(total/1048576),"elapsedSeconds":round(time.monotonic()-start)}),flush=True)
            if limit and nodes>=limit:break
    result={"complete":not limit,"nodes":nodes,"edges":edges,"shallowBytes":total,"rootId":root_id,"timestampMicroseconds":metadata.timeStamp,"allocationFrameRecords":frame_count,"nodeRecordBytes":node_record.size,"edgeRecordBytes":edge_record.size,
        "classesByCount":[{"type":k[0],"class":k[1],"count":v,"shallowBytes":sizes[k]} for k,v in counts.most_common(45)],
        "classesByBytes":[{"type":k[0],"class":k[1],"shallowBytes":v,"count":counts[k]} for k,v in sizes.most_common(30)],
        "rootEdgeNames":roots.most_common(40),"largeNodes":sorted(large,reverse=True)[:100],"elapsedSeconds":time.monotonic()-start}
    (output/"strings.json").write_text(json.dumps(strings),encoding="utf8")
    (output/"census.json").write_text(json.dumps(result,indent=2),encoding="utf8")
    print(json.dumps(result,indent=2),flush=True)

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("snapshot",type=pathlib.Path);p.add_argument("--output",type=pathlib.Path,default=ROOT/"dist-test/fxsnapshot-analysis");p.add_argument("--limit",type=int);a=p.parse_args()
    output=a.output.resolve()
    if not output.is_relative_to(ROOT):raise SystemExit("Analysis output must stay inside Studio")
    census(a.snapshot,output,a.limit)
