# Keeping the PC awake while we work (PowerToys Awake)

Decided 2026-12-01. Part of our process for every Claude Code session.

- **How:** `tools/awake.ps1` edits only the PowerToys Awake settings file (PowerToys runs Awake with `--use-pt-config` and reapplies changes live; confirmed in the Awake log: "Expirable keep-awake ... Setting state to ES_SYSTEM_REQUIRED"). It never starts or kills a process.
- **Always with an expiry:** mode "expires at a time". If the "off" never runs (crash, closed window), Awake releases the PC by itself.
- **Automatic (user-level hooks in `C:\Users\guido\.claude\settings.json`, active from the next session):**
  - `UserPromptSubmit` -> `awake.ps1 on 90` (a work turn starts: awake for 90 more minutes)
  - `PreToolUse` on Bash, PowerShell, Agent -> `awake.ps1 on 60` (long tools and subagents keep it awake; the script skips the write while the expiry is still far)
  - `Stop` -> `awake.ps1 grace 15` (the turn ended: only 15 more minutes, in case background agents still run; never shortens a longer expiry)
  - `SessionEnd` -> `awake.ps1 off`
- **By hand:** `powershell -NoProfile -File tools\awake.ps1 on 90 | grace 15 | off | status`.
- **Limit:** Awake blocks sleep from inactivity. Closing the laptop lid is a separate Windows setting ("When I close the lid": Do nothing) and is not changed by us.
- **To remove:** delete the `hooks` block from `C:\Users\guido\.claude\settings.json` and run `awake.ps1 off`.
