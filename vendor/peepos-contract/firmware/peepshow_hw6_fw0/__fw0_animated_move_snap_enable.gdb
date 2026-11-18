set pagination off
if g_ps_effect_trace.api_version != 9
printf "Not armed: requires trace API9 and matching firmware/ELF.\n"
else
if g_ps_effect_trace.active || g_ps_effect_trace.request
printf "Not armed: capture/search outstanding. Capture it or use the manual freeze helper first.\n"
else
set var g_ps_effect_trace.search = 0
set var g_ps_effect_trace.request = 3
printf "Armed snapping-move search. Resume from settled gameplay, then move the player normally.\n"
printf "First move selects the actor; normal moves re-arm automatically for that actor in this Scene.\n"
printf "No intermediate integer displacement with a successful transfer/receipt freezes the capture.\n"
printf "After a snap, let movement settle, wake for debugger access, pause and source __fw0_animated_move_trace_capture.gdb.\n"
printf "For a poor slide not detected automatically: pause and source __fw0_animated_move_trace_freeze.gdb.\n"
printf "Menu/shell interruption, Scene replacement, failure or full buffer stop the search separately. Save evidence before rearming.\n"
printf "Arming replaces previous evidence on the next move. No timeout wake or power/clock changes.\n"
end
end
