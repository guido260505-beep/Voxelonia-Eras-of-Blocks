## PROTOTYPE - NOT FOR PRODUCTION (throwaway spike; findings go to production/qa/evidence/ and the ADRs)
## Spike for ADR-0012 (save format and atomic replace).
## Run: godot --headless --path . -s prototypes/perf-spike-m1/save_spike.gd
## Checks, on this machine (Windows, NTFS), in Godot 4.7.2:
##   1. DirAccess.rename over an EXISTING file: does it replace it, or refuse?
##   2. The planned sequence live -> .bak, tmp -> live, delete .bak.
##   3. JSON round trip of 64-bit integers (hash) as numbers vs decimal strings.
##   4. A device-style name ("CON") and a case-only collision.
extends SceneTree


func _init() -> void:
	print("== Voxelonia spike: save file replace ==")
	print("Godot ", Engine.get_version_info().string, "  OS ", OS.get_name(), "  user dir ", OS.get_user_data_dir())
	var dir_path := "user://spike_saves"
	DirAccess.make_dir_recursive_absolute(dir_path)
	var d := DirAccess.open(dir_path)
	var live := dir_path + "/slot1.json"
	var tmp := dir_path + "/slot1.json.tmp"
	var bak := dir_path + "/slot1.json.bak"
	_write(live, "OLD")
	_write(tmp, "NEW")
	# 1. rename over existing file
	var err: int = d.rename("slot1.json.tmp", "slot1.json")
	print("1. DirAccess.rename(tmp -> existing live): error code ", err, " (0 = OK)  live now = '", _read(live), "'  tmp exists = ", FileAccess.file_exists(tmp))
	if err != OK:
		print("   -> rename does NOT overwrite; the planned sequence (live -> .bak first) is required. Result live still = '", _read(live), "'")
	# 2. planned sequence
	_write(live, "OLD2")
	_write(tmp, "NEW2")
	var e1: int = d.rename("slot1.json", "slot1.json.bak")
	var e2: int = d.rename("slot1.json.tmp", "slot1.json")
	var e3: int = d.remove("slot1.json.bak")
	print("2. live->bak ", e1, ", tmp->live ", e2, ", remove bak ", e3, "  => live = '", _read(live), "' bak exists = ", FileAccess.file_exists(bak), " tmp exists = ", FileAccess.file_exists(tmp))
	# 2b. recovery: crash after live->bak, before tmp->live
	_write(live, "GOOD")
	d.rename("slot1.json", "slot1.json.bak")
	print("2b. simulated crash between the two renames: live exists = ", FileAccess.file_exists(live), "  bak = '", _read(bak), "' (recovery rule: if live is missing and .bak exists, restore .bak)")
	d.rename("slot1.json.bak", "slot1.json")
	print("    recovery restores live = '", _read(live), "'")
	# 3. JSON integers
	var big: int = 0x7FFFFFFFFFFFF123
	var as_num: Variant = JSON.parse_string(JSON.stringify({"h": big}))
	var as_str: Variant = JSON.parse_string(JSON.stringify({"h": str(big)}))
	print("3. 64-bit int ", big, " as JSON number -> ", as_num["h"], " (type ", typeof(as_num["h"]), ", float=", typeof(as_num["h"]) == TYPE_FLOAT, ")  as decimal string -> ", as_str["h"], " parsed back = ", int(as_str["h"]), " equal = ", int(as_str["h"]) == big)
	var small: int = 123456789
	var small_back: Variant = JSON.parse_string(JSON.stringify({"v": small}))["v"]
	print("   small int ", small, " round trip type ", typeof(small_back), " (TYPE_FLOAT=", TYPE_FLOAT, ", TYPE_INT=", TYPE_INT, ") value ", small_back)
	# 4. device name and case collision
	var f_con := FileAccess.open(dir_path + "/CON.json", FileAccess.WRITE)
	print("4. open 'CON.json' for write: ", "OK" if f_con != null else "FAILED (" + str(FileAccess.get_open_error()) + ")")
	if f_con != null:
		f_con.close()
	_write(dir_path + "/Slot2.json", "A")
	_write(dir_path + "/slot2.json", "B")
	print("   'Slot2.json' then 'slot2.json': Slot2 content = '", _read(dir_path + "/Slot2.json"), "' (same file on a case-insensitive filesystem if 'B')")
	# cleanup
	for f in d.get_files():
		d.remove(f)
	DirAccess.remove_absolute(ProjectSettings.globalize_path(dir_path))
	quit(0)


func _write(path: String, text: String) -> void:
	var f := FileAccess.open(path, FileAccess.WRITE)
	if f == null:
		print("   (write failed for ", path, ": ", FileAccess.get_open_error(), ")")
		return
	f.store_string(text)
	f.close()


func _read(path: String) -> String:
	if not FileAccess.file_exists(path):
		return "<missing>"
	return FileAccess.get_file_as_string(path)
