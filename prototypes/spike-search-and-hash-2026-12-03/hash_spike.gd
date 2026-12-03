## PROTOTYPE - NOT FOR PRODUCTION. SPIKE (throwaway).
## Question: how long does "export the state + hash it" take on the main thread for a Milestone 1
## sized game with 1,000 villagers? ADR-0017 row "Save snapshot (export + hash)" = 50 ms p99.
## The gate-check estimated 160 to 320 ms and nobody had measured it.
##
## Also checks what ADR-0006 asks to verify: GDScript 64-bit signed multiplication wraps modulo
## 2^64 and gives the published FNV-1a 64 test vectors.
##
## Run (from the repo root, Godot 4.7.2):
##   godot --headless --path . -s prototypes/spike-search-and-hash-2026-12-03/hash_spike.gd
extends SceneTree

const FNV_OFFSET := -3750763034362895579 # 0xcbf29ce484222325 as a signed 64-bit int (ADR-0006)
const FNV_PRIME := 0x100000001b3

class Vill:
	var id: int
	var faction: int
	var px: int
	var pz: int
	var prev_px: int # not exported (ADR-0006), present so the export has something to skip
	var prev_pz: int
	var job: PackedInt64Array # 8 ints: kind, target, goal, resource, phase, timer, route_goal, requested_at
	var dest: int
	var path: PackedInt32Array
	var result: int


func _init() -> void:
	_check_vectors()
	var rng := RandomNumberGenerator.new()
	rng.seed = 12345
	for villagers in [15, 100, 1000]:
		_measure(villagers, rng)
	quit()


func fnv_bytes(bytes: PackedByteArray) -> int:
	var h := FNV_OFFSET
	for b in bytes:
		h = (h ^ b) * FNV_PRIME
	return h


func fnv_ints_shift(arr: PackedInt64Array) -> int:
	# variant A: take each byte with shifts
	var h := FNV_OFFSET
	for v in arr:
		for i in 8:
			h = (h ^ ((v >> (i * 8)) & 0xFF)) * FNV_PRIME
	return h


func fnv_ints_bytes(arr: PackedInt64Array) -> int:
	# variant B: let the engine produce the little-endian bytes, then loop over them
	return fnv_bytes(arr.to_byte_array())


func hex64(h: int) -> String:
	return "%08x%08x" % [(h >> 32) & 0xFFFFFFFF, h & 0xFFFFFFFF]


func _check_vectors() -> void:
	# Published FNV-1a 64 test vectors.
	var cases := {
		"": "cbf29ce484222325",
		"a": "af63dc4c8601ec8c",
		"foobar": "85944171f73967e8",
	}
	var ok := true
	for s in cases:
		var got := hex64(fnv_bytes(s.to_utf8_buffer()))
		var pass_: bool = got == cases[s]
		ok = ok and pass_
		print("vector '%s': got %s expected %s %s" % [s, got, cases[s], "OK" if pass_ else "FAIL"])
	# integer 1 as 8 bytes little-endian through both variants must agree
	var a := PackedInt64Array([1, -2, 123456789012345])
	var same := fnv_ints_shift(a) == fnv_ints_bytes(a)
	print("variant A equals variant B: ", same)
	print("64-bit multiply wraps and gives the test vectors: ", ok and same)


func _make_state(n_vill: int, rng: RandomNumberGenerator) -> Dictionary:
	var vills: Array = []
	for i in n_vill:
		var v := Vill.new()
		v.id = i + 1
		v.faction = 1
		v.px = rng.randi_range(0, 128 * 256 - 1)
		v.pz = rng.randi_range(0, 128 * 256 - 1)
		v.prev_px = v.px
		v.prev_pz = v.pz
		v.job = PackedInt64Array([1, rng.randi_range(0, 16383), -1, 0, 2, rng.randi_range(0, 40), -1, -1])
		v.dest = rng.randi_range(-1, 16383)
		var plen := rng.randi_range(0, 50) # a walking villager holds the rest of its path
		v.path = PackedInt32Array()
		v.path.resize(plen)
		for k in plen:
			v.path[k] = rng.randi_range(0, 16383)
		v.result = rng.randi_range(0, 3)
		vills.append(v)
	var nodes: Array = []
	for i in 600:
		nodes.append([i + 1, rng.randi_range(0, 2), rng.randi_range(0, 16383), rng.randi_range(0, 60)])
	var builds: Array = []
	for i in 30:
		builds.append([i + 1, rng.randi_range(0, 3), rng.randi_range(0, 16383), 2, 5, 5, 0, 150])
	var searches: Array = []
	for i in 20:
		searches.append([i + 1, rng.randi_range(0, 16383), 3, rng.randi_range(0, 5000), rng.randi_range(0, 300), 0])
	return {"vills": vills, "nodes": nodes, "builds": builds, "searches": searches}


func _export(st: Dictionary) -> PackedInt64Array:
	# canonical stream of ADR-0006 Decision 1 (counts first, ascending id, no floats, no prev_pos)
	var out := PackedInt64Array()
	out.append_array(PackedInt64Array([12345, 5000, 987654321, 2000, 17])) # seed, tick, rng, next_id, occupancy_version
	out.append(1) # factions: count
	out.append_array(PackedInt64Array([1, 50, 0, 50, 0, 0]))
	out.append(st.nodes.size())
	for r in st.nodes:
		out.append_array(PackedInt64Array(r))
	out.append(st.builds.size())
	for r in st.builds:
		out.append_array(PackedInt64Array(r))
	out.append(st.vills.size())
	for v in st.vills:
		out.append(v.id)
		out.append(v.faction)
		out.append(v.px)
		out.append(v.pz)
		out.append_array(v.job)
		out.append(v.dest)
		out.append(v.path.size())
		for t in v.path:
			out.append(t)
		out.append(v.result)
	out.append(st.searches.size())
	for r in st.searches:
		out.append_array(PackedInt64Array(r))
	out.append(0) # command queue count
	return out


func _stats(vals: Array) -> String:
	var s := vals.duplicate()
	s.sort()
	var sum := 0.0
	for x in s:
		sum += x
	return "mean %.2f ms  p99 %.2f ms  max %.2f ms" % [sum / s.size() / 1000.0, s[min(s.size() - 1, int(s.size() * 0.99))] / 1000.0, s[-1] / 1000.0]


func _measure(n_vill: int, rng: RandomNumberGenerator) -> void:
	var st := _make_state(n_vill, rng)
	var runs := 30
	var t_export: Array = []
	var t_hash_a: Array = []
	var t_hash_b: Array = []
	var t_copy: Array = []
	var t_json: Array = []
	var ints := 0
	for r in runs:
		var t0 := Time.get_ticks_usec()
		var exported := _export(st)
		var t1 := Time.get_ticks_usec()
		var ha := fnv_ints_shift(exported)
		var t2 := Time.get_ticks_usec()
		var hb := fnv_ints_bytes(exported)
		var t3 := Time.get_ticks_usec()
		var snap := {"state": exported.duplicate()} # the detached snapshot that crosses to the worker
		var t4 := Time.get_ticks_usec()
		var js := JSON.stringify({"state": Array(exported)})
		var t5 := Time.get_ticks_usec()
		assert(ha == hb)
		ints = exported.size()
		t_export.append(t1 - t0)
		t_hash_a.append(t2 - t1)
		t_hash_b.append(t3 - t2)
		t_copy.append(t4 - t3)
		t_json.append(t5 - t4)
		if js.length() == 0 or snap.is_empty():
			print("unexpected")
	print("--- %d villagers: %d integers in the stream (%d bytes hashed) ---" % [n_vill, ints, ints * 8])
	print("export (build the stream)      : ", _stats(t_export))
	print("hash, variant A (shifts)       : ", _stats(t_hash_a))
	print("hash, variant B (to_byte_array): ", _stats(t_hash_b))
	print("detach copy of the stream      : ", _stats(t_copy))
	print("JSON encode (worker thread)    : ", _stats(t_json))
	var best := t_hash_a if (_mean(t_hash_a) < _mean(t_hash_b)) else t_hash_b
	var total: Array = []
	for i in runs:
		total.append(t_export[i] + best[i] + t_copy[i])
	print("main thread total = export + best hash + detach copy: ", _stats(total))


func _mean(a: Array) -> float:
	var s := 0.0
	for x in a:
		s += x
	return s / a.size()
