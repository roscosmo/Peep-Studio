set pagination off
if g_ps_effect_trace.api_version != 9
printf "No changes: requires trace API9 and matching ELF.\n"
else
if g_ps_effect_trace.complete && !g_ps_effect_trace.request
printf "Already frozen; preserving the original reason and evidence.\n"
else
set var g_ps_effect_trace.request = 0
set var g_ps_effect_trace.search = 0
set var g_ps_effect_trace.active = 0
set var g_ps_effect_trace.complete = 1
set var g_ps_effect_trace.reason = 8
printf "Manually frozen current/last move. Partial capture is possible; this does not assert a snap or completed move.\n"
end
printf "Source __fw0_animated_move_trace_capture.gdb to read evidence. No target function calls, resume or reset.\n"
end
