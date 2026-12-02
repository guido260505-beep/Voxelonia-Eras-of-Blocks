## PROTOTYPE - NOT FOR PRODUCTION (throwaway spike; findings go to production/qa/evidence/ and the ADRs)
## Throwaway spike for ADR-0003 (entity storage), ADR-0015 (A* budgets) and ADR-0017 (envelope).
## Run: godot --headless --path . -s prototypes/perf-spike-m1/sim_spike.gd
## Measures, on this machine, in GDScript:
##   1. one simulation tick for 1,000 villagers, stored as RefCounted records vs packed arrays;
##   2. a single A* search on a 128 x 128 map (the 16,384 expansion cap = the whole map).
## Not production code. Integer-only, ascending id, mulberry32 masked to 32 bits (ADR-0002).
extends SceneTree

const N := 1000
const TICKS := 600
const MAP := 128
const SUB := 256            ## sub-tile units per tile
const M32 := 0xFFFFFFFF
const DX: PackedInt32Array = [0, -1, 1, 0]
const DZ: PackedInt32Array = [-1, 0, 0, 1]

var rng_state: int = 12345
var cost_pct: PackedInt32Array = PackedInt32Array()   ## entering cost per tile, percent of base


class Rec:
	extends RefCounted
	var id: int = 0
	var x: int = 0
	var z: int = 0
	var tx: int = 0
	var tz: int = 0
	var speed: int = 0
	var phase: int = 0
	var timer: int = 0


func rng_next() -> int:
	rng_state = (rng_state + 0x6D2B79F5) & M32
	var t: int = ((rng_state ^ (rng_state >> 15)) * (1 | rng_state)) & M32
	t = ((t + (((t ^ (t >> 7)) * (61 | t)) & M32)) ^ t) & M32
	return (t ^ (t >> 14)) & M32


func floor_div(a: int, b: int) -> int:
	var q: int = a / b
	if (a % b != 0) and ((a < 0) != (b < 0)):
		q -= 1
	return q


func _init() -> void:
	print("== Voxelonia spike: simulation and A* ==")
	print("Godot ", Engine.get_version_info().string, "  N=", N, "  ticks=", TICKS)
	_make_map()
	var rec_result: Dictionary = _run_records()
	var soa_result: Dictionary = _run_soa()
	_report("records (RefCounted)", rec_result)
	_report("struct-of-arrays (Packed)", soa_result)
	print("final checksums (must match, same logic): records=", rec_result.checksum, " soa=", soa_result.checksum)
	_run_astar()
	quit(0)


func _make_map() -> void:
	cost_pct.resize(MAP * MAP)
	var s: int = 777
	for i in MAP * MAP:
		s = (s * 1103515245 + 12345) & M32
		var r: int = (s >> 16) % 100
		cost_pct[i] = 100 if r < 80 else (150 if r < 92 else 300)


func _run_records() -> Dictionary:
	rng_state = 12345
	var vs: Array[Rec] = []
	for i in N:
		var v := Rec.new()
		v.id = i
		v.x = (rng_next() % (MAP * SUB))
		v.z = (rng_next() % (MAP * SUB))
		v.tx = (rng_next() % (MAP * SUB))
		v.tz = (rng_next() % (MAP * SUB))
		v.speed = 8 + (rng_next() % 8)
		vs.append(v)
	var times: PackedInt64Array = PackedInt64Array()
	for t in TICKS:
		var t0: int = Time.get_ticks_usec()
		for i in vs.size():          ## ascending id
			var v: Rec = vs[i]
			if v.timer > 0:
				v.timer -= 1
				continue
			var tile: int = (v.z >> 8) * MAP + (v.x >> 8)
			var step: int = floor_div(v.speed * 100, cost_pct[tile])
			if step < 1:
				step = 1
			var dx: int = v.tx - v.x
			var dz: int = v.tz - v.z
			if dx == 0 and dz == 0:
				v.phase = (v.phase + 1) % 4
				v.timer = rng_next() % 10
				v.tx = rng_next() % (MAP * SUB)
				v.tz = rng_next() % (MAP * SUB)
				continue
			if absi(dx) >= absi(dz):
				v.x += clampi(dx, -step, step)
			else:
				v.z += clampi(dz, -step, step)
		times.append(Time.get_ticks_usec() - t0)
	var sum: int = 0
	for v in vs:
		sum = (sum * 31 + v.x * 7 + v.z * 13 + v.phase) & M32
	return {"times": times, "checksum": sum}


func _run_soa() -> Dictionary:
	rng_state = 12345
	var x := PackedInt32Array()
	var z := PackedInt32Array()
	var tx := PackedInt32Array()
	var tz := PackedInt32Array()
	var speed := PackedInt32Array()
	var phase := PackedInt32Array()
	var timer := PackedInt32Array()
	x.resize(N); z.resize(N); tx.resize(N); tz.resize(N); speed.resize(N); phase.resize(N); timer.resize(N)
	for i in N:
		x[i] = (rng_next() % (MAP * SUB))
		z[i] = (rng_next() % (MAP * SUB))
		tx[i] = (rng_next() % (MAP * SUB))
		tz[i] = (rng_next() % (MAP * SUB))
		speed[i] = 8 + (rng_next() % 8)
	var times: PackedInt64Array = PackedInt64Array()
	for t in TICKS:
		var t0: int = Time.get_ticks_usec()
		for i in N:
			if timer[i] > 0:
				timer[i] -= 1
				continue
			var tile: int = (z[i] >> 8) * MAP + (x[i] >> 8)
			var step: int = floor_div(speed[i] * 100, cost_pct[tile])
			if step < 1:
				step = 1
			var dx: int = tx[i] - x[i]
			var dz: int = tz[i] - z[i]
			if dx == 0 and dz == 0:
				phase[i] = (phase[i] + 1) % 4
				timer[i] = rng_next() % 10
				tx[i] = rng_next() % (MAP * SUB)
				tz[i] = rng_next() % (MAP * SUB)
				continue
			if absi(dx) >= absi(dz):
				x[i] += clampi(dx, -step, step)
			else:
				z[i] += clampi(dz, -step, step)
		times.append(Time.get_ticks_usec() - t0)
	var sum: int = 0
	for i in N:
		sum = (sum * 31 + x[i] * 7 + z[i] * 13 + phase[i]) & M32
	return {"times": times, "checksum": sum}


func _stats(times: PackedInt64Array) -> Dictionary:
	var a: Array = Array(times)
	a.sort()
	var total: int = 0
	for v in a:
		total += v
	var p99: int = a[int(a.size() * 0.99)]
	return {"mean_ms": float(total) / a.size() / 1000.0, "p99_ms": p99 / 1000.0, "max_ms": a[a.size() - 1] / 1000.0}


func _report(label: String, r: Dictionary) -> void:
	var s: Dictionary = _stats(r.times)
	print("%-28s mean %.3f ms   p99 %.3f ms   max %.3f ms   (1,000 villagers, one tick)" % [label, s.mean_ms, s.p99_ms, s.max_ms])


## ---- A* (ADR-0015): binary heap on packed int64 keys (f, h, tile_index) ----
var g_cost: PackedInt32Array = PackedInt32Array()
var g_parent: PackedInt32Array = PackedInt32Array()
var g_gen: PackedInt32Array = PackedInt32Array()
var g_closed: PackedInt32Array = PackedInt32Array()
var heap: PackedInt64Array = PackedInt64Array()
var heap_n: int = 0
var gen: int = 0
var blocked: PackedByteArray = PackedByteArray()


func heap_push(key: int) -> void:
	if heap_n >= heap.size():
		heap.resize(heap.size() * 2)
	var i: int = heap_n
	heap_n += 1
	while i > 0:
		var p: int = (i - 1) >> 1
		if heap[p] <= key:
			break
		heap[i] = heap[p]
		i = p
	heap[i] = key


func heap_pop() -> int:
	var top: int = heap[0]
	heap_n -= 1
	if heap_n > 0:
		var key: int = heap[heap_n]
		var i: int = 0
		while true:
			var c: int = 2 * i + 1
			if c >= heap_n:
				break
			if c + 1 < heap_n and heap[c + 1] < heap[c]:
				c += 1
			if heap[c] >= key:
				break
			heap[i] = heap[c]
			i = c
		heap[i] = key
	return top


## Returns {expansions, found}. Cap 16,384 expansions (ADR-0015).
func astar(start: int, goal: int) -> Dictionary:
	gen += 1
	heap_n = 0
	var gx: int = goal % MAP
	var gz: int = goal / MAP
	g_cost[start] = 0
	g_gen[start] = gen
	g_parent[start] = -1
	g_closed[start] = 0
	heap_push((0 << 40) | (0 << 20) | start)
	var expansions: int = 0
	while heap_n > 0:
		var key: int = heap_pop()
		var idx: int = key & 0xFFFFF
		if g_closed[idx] == gen:
			continue
		g_closed[idx] = gen
		if idx == goal:
			return {"expansions": expansions, "found": true}
		expansions += 1
		if expansions >= 16384:
			return {"expansions": expansions, "found": false}
		var x: int = idx % MAP
		var z: int = idx / MAP
		for k in 4:                    ## N, W, E, S (no per-expansion allocation)
			var nx: int = x + DX[k]
			var nz: int = z + DZ[k]
			if nx < 0 or nz < 0 or nx >= MAP or nz >= MAP:
				continue
			var n: int = nz * MAP + nx
			if blocked[n] == 1:
				continue
			var ng: int = g_cost[idx] + cost_pct[n]
			if g_gen[n] != gen or ng < g_cost[n]:
				g_gen[n] = gen
				g_cost[n] = ng
				g_parent[n] = idx
				var h: int = (absi(nx - gx) + absi(nz - gz)) * 100
				heap_push(((ng + h) << 40) | (h << 20) | n)
	return {"expansions": expansions, "found": false}


func _run_astar() -> void:
	g_cost.resize(MAP * MAP)
	g_parent.resize(MAP * MAP)
	g_gen.resize(MAP * MAP)
	g_closed.resize(MAP * MAP)
	heap.resize(65536)
	blocked.resize(MAP * MAP)
	var s: int = 4242
	for i in MAP * MAP:
		s = (s * 1103515245 + 12345) & M32
		blocked[i] = 1 if ((s >> 16) % 100) < 12 else 0
	# Typical searches between random free tiles.
	var times: PackedInt64Array = PackedInt64Array()
	var exps: PackedInt32Array = PackedInt32Array()
	var done: int = 0
	while done < 200:
		s = (s * 1103515245 + 12345) & M32
		var a: int = (s >> 8) % (MAP * MAP)
		s = (s * 1103515245 + 12345) & M32
		var b: int = (s >> 8) % (MAP * MAP)
		if blocked[a] == 1 or blocked[b] == 1 or a == b:
			continue
		var t0: int = Time.get_ticks_usec()
		var r: Dictionary = astar(a, b)
		times.append(Time.get_ticks_usec() - t0)
		exps.append(r.expansions)
		done += 1
	var st: Dictionary = _stats(times)
	var etotal: int = 0
	var emax: int = 0
	for e in exps:
		etotal += e
		emax = maxi(emax, e)
	print("A* typical (200 random searches): mean %.3f ms  p99 %.3f ms  max %.3f ms  mean expansions %d  max expansions %d" % [st.mean_ms, st.p99_ms, st.max_ms, etotal / exps.size(), emax])
	# Worst case: unreachable goal, wall it in so the search expands the whole reachable map up to the cap.
	var goal: int = (MAP / 2) * MAP + (MAP / 2)
	for d in [[-1, 0], [1, 0], [0, -1], [0, 1]]:
		blocked[(MAP / 2 + d[1]) * MAP + (MAP / 2 + d[0])] = 1
	blocked[goal] = 0
	var wt: PackedInt64Array = PackedInt64Array()
	var wexp: int = 0
	for k in 20:
		var t1: int = Time.get_ticks_usec()
		var r2: Dictionary = astar(0 if blocked[0] == 0 else 1, goal)
		wt.append(Time.get_ticks_usec() - t1)
		wexp = r2.expansions
	var ws: Dictionary = _stats(wt)
	print("A* worst case (unreachable, %d expansions, cap 16384): mean %.3f ms  p99 %.3f ms  max %.3f ms" % [wexp, ws.mean_ms, ws.p99_ms, ws.max_ms])
	print("Route budget check (ADR-0015, 20,000 expansions per tick): worst single search above times 20000/%d" % maxi(wexp, 1))
