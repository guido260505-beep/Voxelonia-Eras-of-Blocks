## PROTOTYPE - NOT FOR PRODUCTION (throwaway spike; findings go to production/qa/evidence/ and the ADRs)
## Spike for ADR-0010 (voxel rendering) and ADR-0017 (frame envelope).
## Run (needs a window and the GPU, NOT headless):
##   godot --path . res://prototypes/perf-spike-m1/render_spike.tscn -- mode=parts
##   godot --path . res://prototypes/perf-spike-m1/render_spike.tscn -- mode=multimesh
## Draws a ground (128 x 128 tiles, 16 x 16-tile static chunks) and 1,000 humanoid units of 8 box parts
## moving and swinging every frame. Prints frame time, update time and draw calls, then quits.
extends Node3D

const MAP := 128
const TILE := 1.6                 ## 16 cubes of 0.1 m
const UNITS := 1000
const PARTS := 8
const WARMUP := 60
const FRAMES := 300

var mode: String = "parts"
var part_instances: Array = []    ## parts mode: one MeshInstance3D per part
var multimeshes: Array = []       ## multimesh mode: one MultiMesh per part kind
var frame_times: Array = []
var update_times: Array = []
var draw_calls: Array = []
var prims: Array = []
var frame_no: int = 0
var phase_offset: PackedFloat32Array = PackedFloat32Array()
var ux: PackedFloat32Array = PackedFloat32Array()
var uz: PackedFloat32Array = PackedFloat32Array()
var dirx: PackedFloat32Array = PackedFloat32Array()
var dirz: PackedFloat32Array = PackedFloat32Array()
var part_offsets: Array = [
	Vector3(0, 0.55, 0), Vector3(0, 0.95, 0), Vector3(-0.2, 0.6, 0), Vector3(0.2, 0.6, 0),
	Vector3(-0.1, 0.2, 0), Vector3(0.1, 0.2, 0), Vector3(0, 0.55, 0.12), Vector3(0, 1.1, 0)]
var part_sizes: Array = [
	Vector3(0.4, 0.5, 0.2), Vector3(0.25, 0.25, 0.25), Vector3(0.12, 0.45, 0.12), Vector3(0.12, 0.45, 0.12),
	Vector3(0.14, 0.4, 0.14), Vector3(0.14, 0.4, 0.14), Vector3(0.3, 0.3, 0.08), Vector3(0.3, 0.06, 0.3)]


func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("mode="):
			mode = a.substr(5)
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	Engine.max_fps = 0
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color(0.5, 0.6, 0.7)
	add_child(env)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-50, -30, 0)
	add_child(light)
	_build_ground()
	_build_units()
	var cam := Camera3D.new()
	cam.position = Vector3(MAP * TILE * 0.5, 55, MAP * TILE * 0.5 + 45)
	cam.rotation_degrees = Vector3(-52, 0, 0)
	cam.far = 500
	add_child(cam)
	print("== render spike mode=", mode, " units=", UNITS, " parts/unit=", PARTS, " window=", DisplayServer.window_get_size())
	print("GPU: ", RenderingServer.get_video_adapter_name(), "  renderer: ", RenderingServer.get_current_rendering_method())


func _build_ground() -> void:
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 0.9
	var chunk := 16
	var s: int = 99
	var heights := PackedInt32Array()
	heights.resize(MAP * MAP)
	for i in MAP * MAP:
		s = (s * 1103515245 + 12345) & 0xFFFFFFFF
		heights[i] = ((s >> 16) % 3)
	for cz in MAP / chunk:
		for cx in MAP / chunk:
			var verts := PackedVector3Array()
			var cols := PackedColorArray()
			var norms := PackedVector3Array()
			for tz in range(cz * chunk, cz * chunk + chunk):
				for tx in range(cx * chunk, cx * chunk + chunk):
					var h: float = heights[tz * MAP + tx] * 0.1
					var x0: float = tx * TILE
					var z0: float = tz * TILE
					var c := Color(0.35 + 0.05 * heights[tz * MAP + tx], 0.55, 0.3)
					_quad(verts, cols, norms, Vector3(x0, h, z0), Vector3(x0 + TILE, h, z0), Vector3(x0 + TILE, h, z0 + TILE), Vector3(x0, h, z0 + TILE), Vector3.UP, c)
					# side faces down to a lower neighbour (east and south)
					if tx + 1 < MAP:
						var hn: float = heights[tz * MAP + tx + 1] * 0.1
						if hn < h:
							_quad(verts, cols, norms, Vector3(x0 + TILE, h, z0 + TILE), Vector3(x0 + TILE, h, z0), Vector3(x0 + TILE, hn, z0), Vector3(x0 + TILE, hn, z0 + TILE), Vector3.RIGHT, c.darkened(0.2))
					if tz + 1 < MAP:
						var hs: float = heights[(tz + 1) * MAP + tx] * 0.1
						if hs < h:
							_quad(verts, cols, norms, Vector3(x0, h, z0 + TILE), Vector3(x0 + TILE, h, z0 + TILE), Vector3(x0 + TILE, hs, z0 + TILE), Vector3(x0, hs, z0 + TILE), Vector3.BACK, c.darkened(0.3))
			var arr: Array = []
			arr.resize(Mesh.ARRAY_MAX)
			arr[Mesh.ARRAY_VERTEX] = verts
			arr[Mesh.ARRAY_COLOR] = cols
			arr[Mesh.ARRAY_NORMAL] = norms
			var m := ArrayMesh.new()
			m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
			var mi := MeshInstance3D.new()
			mi.mesh = m
			mi.material_override = mat
			add_child(mi)


func _quad(v: PackedVector3Array, c: PackedColorArray, n: PackedVector3Array, a: Vector3, b: Vector3, d: Vector3, e: Vector3, nrm: Vector3, col: Color) -> void:
	for p in [a, b, d, a, d, e]:
		v.append(p)
		c.append(col)
		n.append(nrm)


func _build_units() -> void:
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = false
	mat.albedo_color = Color(0.7, 0.35, 0.25)
	mat.roughness = 0.9
	var s: int = 5
	phase_offset.resize(UNITS); ux.resize(UNITS); uz.resize(UNITS); dirx.resize(UNITS); dirz.resize(UNITS)
	for i in UNITS:
		s = (s * 1103515245 + 12345) & 0xFFFFFFFF
		ux[i] = 40.0 + float((s >> 8) % 1000) / 1000.0 * 100.0
		s = (s * 1103515245 + 12345) & 0xFFFFFFFF
		uz[i] = 40.0 + float((s >> 8) % 1000) / 1000.0 * 100.0
		s = (s * 1103515245 + 12345) & 0xFFFFFFFF
		var ang: float = float((s >> 8) % 628) / 100.0
		dirx[i] = cos(ang) * 0.02
		dirz[i] = sin(ang) * 0.02
		phase_offset[i] = float(i % 17)
	if mode == "parts":
		for k in PARTS:
			var bm := BoxMesh.new()
			bm.size = part_sizes[k]
			for i in UNITS:
				var mi := MeshInstance3D.new()
				mi.mesh = bm
				mi.material_override = mat
				add_child(mi)
				part_instances.append(mi)
	else:
		for k in PARTS:
			var bm := BoxMesh.new()
			bm.size = part_sizes[k]
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = bm
			mm.instance_count = UNITS
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = mm
			mmi.material_override = mat
			mmi.custom_aabb = AABB(Vector3(0, -2, 0), Vector3(MAP * TILE, 6, MAP * TILE))
			add_child(mmi)
			multimeshes.append(mm)


func _update_units(t: float) -> void:
	for i in UNITS:
		ux[i] += dirx[i]
		uz[i] += dirz[i]
		var swing: float = sin(t * 6.0 + phase_offset[i]) * 0.5
		var yaw: float = atan2(dirx[i], dirz[i])
		var base := Basis(Vector3.UP, yaw)
		var origin := Vector3(ux[i], 0.0, uz[i])
		for k in PARTS:
			var off: Vector3 = part_offsets[k]
			var b: Basis = base
			if k == 2 or k == 5:
				b = base * Basis(Vector3.RIGHT, swing)
			elif k == 3 or k == 4:
				b = base * Basis(Vector3.RIGHT, -swing)
			var xf := Transform3D(b, origin + base * off)
			if mode == "parts":
				(part_instances[k * UNITS + i] as MeshInstance3D).global_transform = xf
			else:
				(multimeshes[k] as MultiMesh).set_instance_transform(i, xf)


func _process(delta: float) -> void:
	frame_no += 1
	var t0: int = Time.get_ticks_usec()
	_update_units(float(frame_no) / 60.0)
	var ut: int = Time.get_ticks_usec() - t0
	if frame_no > WARMUP:
		frame_times.append(delta * 1000.0)
		update_times.append(ut / 1000.0)
		draw_calls.append(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
		prims.append(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	if frame_no >= WARMUP + FRAMES:
		_report()
		get_tree().quit(0)


func _stat(a: Array) -> String:
	var b: Array = a.duplicate()
	b.sort()
	var sum: float = 0.0
	for v in b:
		sum += v
	return "mean %.2f  p99 %.2f  max %.2f" % [sum / b.size(), b[int(b.size() * 0.99)], b[b.size() - 1]]


func _report() -> void:
	print("frame ms  (uncapped, vsync off): ", _stat(frame_times))
	print("GDScript unit update ms        : ", _stat(update_times))
	print("draw calls / frame             : ", _stat(draw_calls))
	print("primitives / frame             : ", _stat(prims))
	var ft: Array = frame_times.duplicate()
	var s: float = 0.0
	for v in ft:
		s += v
	print("approx fps (uncapped)          : %.1f" % (1000.0 / (s / ft.size())))
