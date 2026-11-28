extends Node3D
## Trial viewer: procedural voxel chief's hut in the centre, with every unit of the
## Stone Age sheets (villagers, spearman, archer, heavy infantry, horse, rider) walking
## loops around it. Builds environment, light, ground and an RTS-style camera in code.
## Controls: Space = follow the next unit (then back to the overview), right mouse drag =
## orbit, wheel = zoom. Pass `-- --screenshot=<path>` to save an overview, a hut view and
## one close-up per unit as PNGs, then quit.

const HUT_SCENE_PATH: String = "res://assets/models/trials/hut_chief_trellis2.glb"
const TARGET_WIDTH: float = 8.0
const CAMERA_PITCH_DEG: float = 32.0
## The TRELLIS model is kept only for comparison, parked away from the parade.
const TRELLIS_OFFSET_X: float = 60.0
const VOXEL_DISTANCE: float = 30.0
## Close-up shots: camera angle relative to the unit's heading, and frames to wait.
const CLOSEUP_YAW_DEG: float = 40.0
const CLOSEUP_FRAMES: int = 25
const GROUND_COLOR: Color = Color("#5A6838")
const CAMERA_FOV: float = 24.0
const WARMUP_FRAMES: int = 30
## Every unit walks a loop around the hut: kind, radius (m), speed (m/s), direction (+1 / -1).
const PARADE: Array[Dictionary] = [
	{"kind": "villager_m", "radius": 6.0, "speed": 1.2, "dir": 1.0},
	{"kind": "villager_f", "radius": 7.2, "speed": 1.2, "dir": -1.0},
	{"kind": "spearman", "radius": 8.4, "speed": 1.1, "dir": 1.0},
	{"kind": "archer", "radius": 9.6, "speed": 1.3, "dir": -1.0},
	{"kind": "heavy", "radius": 10.8, "speed": 0.9, "dir": 1.0},
	{"kind": "horse", "radius": 12.4, "speed": 2.0, "dir": -1.0},
	{"kind": "rider", "radius": 14.2, "speed": 2.4, "dir": 1.0},
]
const ORBIT_SENSITIVITY: float = 0.3
const ZOOM_STEP: float = 1.1
const MIN_DISTANCE: float = 4.0
const MAX_DISTANCE: float = 90.0
const FOLLOW_DISTANCE: float = 11.0
const FOLLOW_HEIGHT: float = 1.4
const OVERVIEW_DISTANCE: float = 62.0

var _camera: Camera3D
var _units: Array[Node3D] = []
var _walk_angles: PackedFloat32Array = []
## -1 = overview of the hut; otherwise the index of the unit the camera follows.
var _follow: int = -1
var _yaw: float = 0.0
var _orbiting: bool = false
var _hut: Node3D
var _hut_center: Vector3 = Vector3.ZERO
var _orbit_distance: float = 16.0
var _focus: Vector3 = Vector3.ZERO
var _distance: float = VOXEL_DISTANCE


func _ready() -> void:
	_build_environment()
	_build_sun()
	_build_ground()
	_build_voxel_hut()
	_build_hut()
	_build_units()
	_build_camera()
	_set_follow(-1)
	_set_camera_yaw(0.0)
	var path: String = _get_screenshot_arg()
	if path != "":
		_capture_sequence(path)


## Returns the value of `--screenshot=<path>` from user args, or "" if absent.
func _get_screenshot_arg() -> String:
	for arg: String in OS.get_cmdline_user_args():
		if arg.begins_with("--screenshot="):
			return arg.substr("--screenshot=".length())
	return ""


func _build_environment() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#BFD3E6")
	sky_mat.sky_horizon_color = Color("#EFE4D0")
	sky_mat.ground_horizon_color = Color("#EFE4D0")
	sky_mat.ground_bottom_color = Color("#C9C2A8")
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.ssao_enabled = true
	env.fog_enabled = true
	env.fog_light_color = Color("#EFE4D0")
	env.fog_density = 0.0012
	env.fog_sky_affect = 0.0
	env.ambient_light_energy = 0.55
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"
	we.environment = env
	add_child(we)


func _build_sun() -> void:
	var sun := DirectionalLight3D.new()
	sun.name = "Sun"
	sun.light_color = Color("#FFE3B8")
	sun.light_energy = 1.3
	sun.shadow_enabled = true
	sun.light_angular_distance = 1.5
	sun.shadow_blur = 1.5
	add_child(sun)
	# Behind the hut (-Z, camera sits at +Z), slightly to the side, ~20 deg elevation.
	var horizontal := Vector3(-4.0, 0.0, -10.0)
	var elevation_y: float = horizontal.length() * tan(deg_to_rad(20.0))
	sun.position = Vector3(horizontal.x, elevation_y, horizontal.z)
	sun.look_at(Vector3.ZERO, Vector3.UP)


func _build_ground() -> void:
	var plane := PlaneMesh.new()
	plane.size = Vector2(200.0, 200.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = GROUND_COLOR
	mat.roughness = 1.0
	var mi := MeshInstance3D.new()
	mi.name = "Ground"
	mi.mesh = plane
	mi.material_override = mat
	add_child(mi)


func _build_voxel_hut() -> void:
	var grid: VoxelGrid = HutChief.build_grid()
	var mi: MeshInstance3D = HutChief.build_mesh_instance(grid)
	add_child(mi)
	var arrays: Array = mi.mesh.surface_get_arrays(0)
	print("VOXEL hut voxels: ", grid.count(), " faces: ", VoxelMesher.count_faces(grid),
			" triangles: ", (arrays[Mesh.ARRAY_INDEX] as PackedInt32Array).size() / 3,
			" aabb: ", mi.mesh.get_aabb().size)


## Creates a unit of the given kind (see PARADE); a rider also gets its own horse.
func _make_unit(kind: String, unit_seed: int) -> Node3D:
	match kind:
		"villager_m":
			return Villager.create(unit_seed)
		"villager_f":
			return VillagerFemale.create(unit_seed)
		"spearman":
			return Spearman.create(unit_seed)
		"archer":
			return Archer.create(unit_seed)
		"heavy":
			return HeavyInfantry.create(unit_seed)
		"horse":
			return Horse.create(unit_seed)
		"rider":
			return Horse.create(unit_seed)
	push_error("Unknown unit kind: " + kind)
	return Node3D.new()


func _build_units() -> void:
	for i: int in PARADE.size():
		var kind: String = PARADE[i]["kind"]
		var unit: Node3D = _make_unit(kind, i + 1)
		unit.name = kind
		add_child(unit)
		if kind == "rider":
			(unit as Horse).mount(Rider.create(i + 1))
		_units.append(unit)
		_walk_angles.append(TAU * i / PARADE.size())
	_place_units(0.0)


## Moves each unit along its loop and turns it to face the way it walks.
func _place_units(delta: float) -> void:
	for i: int in _units.size():
		var loop: Dictionary = PARADE[i]
		var radius: float = loop["radius"]
		var dir: float = loop["dir"]
		_walk_angles[i] += float(loop["speed"]) / radius * dir * delta
		var a: float = _walk_angles[i]
		var u: Node3D = _units[i]
		u.position = Vector3(cos(a), 0.0, sin(a)) * radius
		var forward := Vector3(-sin(a), 0.0, cos(a)) * dir
		u.rotation.y = atan2(forward.x, forward.z)


func _process(delta: float) -> void:
	_place_units(delta)
	if _follow >= 0:
		_focus = _units[_follow].position + Vector3(0.0, FOLLOW_HEIGHT, 0.0)
		_set_camera_yaw(_yaw)


## Space: next unit (then back to the overview). Right mouse drag orbits the camera,
## the wheel zooms.
func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and (event as InputEventKey).pressed \
			and (event as InputEventKey).keycode == KEY_SPACE:
		_set_follow(_follow + 1 if _follow + 1 < _units.size() else -1)
		return
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_RIGHT:
			_orbiting = mb.pressed
		elif mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_UP:
			_distance = maxf(MIN_DISTANCE, _distance / ZOOM_STEP)
			_set_camera_yaw(_yaw)
		elif mb.pressed and mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_distance = minf(MAX_DISTANCE, _distance * ZOOM_STEP)
			_set_camera_yaw(_yaw)
	elif event is InputEventMouseMotion and _orbiting:
		_set_camera_yaw(_yaw - (event as InputEventMouseMotion).relative.x * ORBIT_SENSITIVITY)


## Follows unit `index` closely, or returns to the hut overview with -1.
func _set_follow(index: int) -> void:
	_follow = index
	if index < 0:
		_focus = Vector3(0.0, 2.5, 0.0)
		_distance = OVERVIEW_DISTANCE
		_set_camera_yaw(_yaw)
	else:
		_distance = FOLLOW_DISTANCE
		print("Following: ", PARADE[index]["kind"])


## Loads the TRELLIS comparison model if present (the GLB is not committed: 17 MB,
## regenerate it with the Space API if you want it back).
func _build_hut() -> void:
	if not ResourceLoader.exists(HUT_SCENE_PATH):
		return
	var packed: PackedScene = load(HUT_SCENE_PATH)
	_hut = packed.instantiate() as Node3D
	add_child(_hut)
	var aabb: AABB = _compute_aabb(_hut)
	print("HUT original AABB size: ", aabb.size, " position: ", aabb.position)
	print("HUT triangles: ", _count_triangles(_hut))
	var width: float = maxf(aabb.size.x, aabb.size.z)
	var s: float = TARGET_WIDTH / width if width > 0.0 else 1.0
	_hut.scale = Vector3.ONE * s
	# Center on XZ and sit the lowest point on y = 0.
	var c: Vector3 = aabb.get_center()
	_hut.position = Vector3(-c.x * s + TRELLIS_OFFSET_X, -aabb.position.y * s, -c.z * s)
	_hut_center = Vector3(0.0, aabb.size.y * s * 0.4, 0.0)
	_orbit_distance = maxf(TARGET_WIDTH, aabb.size.y * s) * 1.9
	print("HUT scale: ", s, " final height: ", aabb.size.y * s)


func _mesh_nodes(root: Node) -> Array[MeshInstance3D]:
	var out: Array[MeshInstance3D] = []
	var stack: Array[Node] = [root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		if n is MeshInstance3D:
			out.append(n)
		stack.append_array(n.get_children())
	return out


# AABB of all meshes in the hut's local space (before scale/offset).
func _compute_aabb(root: Node3D) -> AABB:
	var result := AABB()
	var first: bool = true
	for mi: MeshInstance3D in _mesh_nodes(root):
		var xf: Transform3D = _relative_transform(mi, root)
		var box: AABB = xf * mi.get_aabb()
		result = box if first else result.merge(box)
		first = false
	return result


func _relative_transform(node: Node3D, root: Node3D) -> Transform3D:
	var xf := Transform3D.IDENTITY
	var cur: Node = node
	while cur != null and cur != root:
		xf = (cur as Node3D).transform * xf
		cur = cur.get_parent()
	return xf


func _count_triangles(root: Node3D) -> int:
	var total: int = 0
	for mi: MeshInstance3D in _mesh_nodes(root):
		var mesh: Mesh = mi.mesh
		for i: int in mesh.get_surface_count():
			var arrays: Array = mesh.surface_get_arrays(i)
			var idx: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
			if idx.size() > 0:
				total += idx.size() / 3
			else:
				total += (arrays[Mesh.ARRAY_VERTEX] as PackedVector3Array).size() / 3
	return total


func _build_camera() -> void:
	_camera = Camera3D.new()
	_camera.name = "Camera"
	_camera.fov = CAMERA_FOV
	_camera.far = 500.0
	add_child(_camera)
	_camera.current = true


## Places the camera on an orbit around the hut at the given yaw (degrees).
func _set_camera_yaw(yaw_deg: float) -> void:
	_yaw = yaw_deg
	var pitch: float = deg_to_rad(CAMERA_PITCH_DEG)
	var yaw: float = deg_to_rad(yaw_deg)
	var offset := Vector3(
		sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)) * _distance
	_camera.position = _focus + offset
	_camera.look_at(_focus, Vector3.UP)


## Saves an overview of the whole parade, a close view of the hut, then one
## close-up per unit (named after its kind).
func _capture_sequence(path: String) -> void:
	var stem: String = path.get_basename()
	var ext: String = path.get_extension()
	await _wait_frames(WARMUP_FRAMES)
	_save_png(path)
	_distance = VOXEL_DISTANCE
	_focus = Vector3(0.0, 2.5, 0.0)
	_set_camera_yaw(0.0)
	await _wait_frames(5)
	_save_png("%s_hut.%s" % [stem, ext])
	for i: int in _units.size():
		_set_follow(i)
		_set_camera_yaw(rad_to_deg(_units[i].rotation.y) + CLOSEUP_YAW_DEG)
		await _wait_frames(CLOSEUP_FRAMES)
		_save_png("%s_%s.%s" % [stem, PARADE[i]["kind"], ext])
	get_tree().quit()


func _wait_frames(count: int) -> void:
	for i: int in count:
		await get_tree().process_frame


func _save_png(path: String) -> void:
	var img: Image = get_viewport().get_texture().get_image()
	var err: int = img.save_png(path)
	print("Saved ", path, " err=", err)
