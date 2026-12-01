class_name Horse
extends Node3D
## Voxel horse (art/sheets/unit-horse.jpg) on pivots, with a procedural four-legged walk.
##
## Grid space is Z up with the head at -Y (it maps to Godot +Z, like VoxelMesher).
## Legs walk in diagonal pairs and are driven by the distance really covered, like
## Humanoid, so hooves do not slide. A Rider can be mounted on the saddle.

const VOXEL_SIZE: float = 0.1
## Grid point that sits on the node origin (between the hooves).
const FEET_CENTER: Vector3 = Vector3(4.0, 11.5, 0.0)
## Top of the saddle, where a rider's hips go.
const SADDLE_TOP: Vector3 = Vector3(4.0, 11.5, 18.0)
const HIP_Z: float = 9.0
const KNEE_Z: float = 5.0
const NECK_BASE: Vector3 = Vector3(4.0, 4.0, 14.0)
const TAIL_BASE: Vector3 = Vector3(4.0, 20.0, 14.0)

## Leg table: x cell, y cell, diagonal sign (+1 / -1) and phase lag (hind legs trail).
const LEGS: Array[Vector4] = [
	Vector4(1, 4, 1, 0.0),
	Vector4(6, 4, -1, 0.0),
	Vector4(1, 17, -1, 0.6),
	Vector4(6, 17, 1, 0.6),
]

# Walk tuning (radians, metres).
const STEP_LENGTH: float = 0.9
const LEG_SWING: float = 0.4
const KNEE_BEND: float = 0.75
const BOB_HEIGHT: float = 0.03
const HEAD_NOD: float = 0.06
const TAIL_SWAY: float = 0.22
const WALK_SPEED_THRESHOLD: float = 0.05
const BLEND_RATE: float = 5.0
const BREATH_RATE: float = 1.8
const BREATH_HEIGHT: float = 0.006

## Bay coat in earth brown: ochre is a tribe colour, so a horse must not wear it (art bible, Section 4).
const COAT: int = VoxelPalette.Base.EARTH
const COAT_SHADE: int = 2
const DARK: int = VoxelPalette.Base.SHADOW

## Walk cycle phase in radians; one full turn is two steps.
var phase: float = 0.0
## 0 = standing, 1 = full walk pose.
var walk_amount: float = 0.0

var _seed: int = 1
var _body: Node3D
var _head: Node3D
var _tail: Node3D
var _hips: Array[Node3D] = []
var _knees: Array[Node3D] = []
var _last_position: Vector3
var _time: float = 0.0


## Creates a horse; `unit_seed` varies the small shade differences.
static func create(unit_seed: int = 1) -> Horse:
	var h := Horse.new()
	h._seed = unit_seed
	return h


func _ready() -> void:
	_build()
	_last_position = global_position


func _process(delta: float) -> void:
	var moved := global_position - _last_position
	moved.y = 0.0
	_last_position = global_position
	advance(moved.length(), delta)


## Advances the animation by `distance` metres walked during `delta` seconds.
func advance(distance: float, delta: float) -> void:
	_time += delta
	var speed: float = distance / delta if delta > 0.0 else 0.0
	var target: float = 1.0 if speed > WALK_SPEED_THRESHOLD else 0.0
	walk_amount = move_toward(walk_amount, target, BLEND_RATE * delta)
	phase = fmod(phase + distance / STEP_LENGTH * PI, TAU)
	_apply_pose()


## Body height offset for a given phase (highest when the legs pass each other).
static func bob_offset(walk_phase: float) -> float:
	return BOB_HEIGHT * (cos(2.0 * walk_phase) + 1.0) * 0.5


## Seats `rider` on the saddle (call after this horse is in the scene tree).
func mount(rider: Humanoid) -> void:
	rider.seated = true
	_body.add_child(rider)
	rider.position = _g(SADDLE_TOP) - _g(FEET_CENTER) - Vector3(0.0, Humanoid.HIP_HEIGHT, 0.0)


func _apply_pose() -> void:
	if _body == null:
		return
	var w: float = walk_amount
	for i in LEGS.size():
		var sign_: float = LEGS[i].z
		var ph: float = phase - LEGS[i].w
		_hips[i].rotation.x = -LEG_SWING * sign_ * sin(ph) * w
		# The knee folds only while this leg swings forward, so the hoof clears the ground.
		_knees[i].rotation.x = KNEE_BEND * maxf(0.0, sign_ * cos(ph)) * w
	var breath: float = BREATH_HEIGHT * sin(_time * BREATH_RATE) * (1.0 - w)
	_body.position.y = bob_offset(phase) * w + breath
	_body.rotation.z = 0.02 * sin(phase) * w
	_head.rotation.x = HEAD_NOD * sin(2.0 * phase) * w
	_tail.rotation.z = TAIL_SWAY * sin(phase - 0.8) * w


# -- model ---------------------------------------------------------------------
func _build() -> void:
	var model := Node3D.new()
	model.name = "Model"
	model.position = -_g(FEET_CENTER)
	add_child(model)
	_body = _pivot(model, "Body", FEET_CENTER, Vector3.ZERO)
	_add_mesh(_body, _body_grid(), FEET_CENTER)
	_head = _pivot(_body, "Head", NECK_BASE, FEET_CENTER)
	_add_mesh(_head, _neck_head_grid(), NECK_BASE)
	_tail = _pivot(_body, "Tail", TAIL_BASE, FEET_CENTER)
	_add_mesh(_tail, _tail_grid(), TAIL_BASE)
	for i in LEGS.size():
		var x0: int = int(LEGS[i].x)
		var y0: int = int(LEGS[i].y)
		var hip_at := Vector3(x0 + 1.0, y0 + 1.0, HIP_Z)
		var knee_at := Vector3(x0 + 1.0, y0 + 1.0, KNEE_Z)
		var hip: Node3D = _pivot(_body, "Hip%d" % i, hip_at, FEET_CENTER)
		_add_mesh(hip, _thigh_grid(x0, y0), hip_at)
		var knee: Node3D = _pivot(hip, "Knee%d" % i, knee_at, hip_at)
		_add_mesh(knee, _shin_grid(x0, y0), knee_at)
		_hips.append(hip)
		_knees.append(knee)
	_apply_pose()


static func _g(p: Vector3) -> Vector3:
	return Vector3(p.x, p.z, -p.y) * VOXEL_SIZE


func _pivot(parent: Node3D, pivot_name: String, at: Vector3, parent_at: Vector3) -> Node3D:
	var n := Node3D.new()
	n.name = pivot_name
	n.position = _g(at) - _g(parent_at)
	parent.add_child(n)
	return n


func _add_mesh(pivot: Node3D, grid: VoxelGrid, at: Vector3) -> void:
	var mi := MeshInstance3D.new()
	mi.mesh = VoxelMesher.build_mesh(grid, VOXEL_SIZE)
	mi.position = -_g(at)
	pivot.add_child(mi)


func _new_grid(salt: int) -> VoxelGrid:
	return VoxelGrid.new(_seed * 131 + salt)


func _body_grid() -> VoxelGrid:
	var g := _new_grid(1)
	# Barrel, deeper chest at the front, rounded rump at the back.
	g.box(Vector3i(1, 4, 9), Vector3i(6, 19, 15), COAT, COAT_SHADE, 0)
	g.box(Vector3i(1, 2, 10), Vector3i(6, 3, 16), COAT, COAT_SHADE, 0)
	g.box(Vector3i(2, 20, 11), Vector3i(5, 20, 15), COAT, COAT_SHADE - 1, 0)
	for x in [1, 6]:
		g.set_voxel(Vector3i(x, 4, 15), VoxelPalette.Base.EARTH, 3, 0)
		g.set_voxel(Vector3i(x, 19, 15), VoxelPalette.Base.EARTH, 3, 0)
	# Red saddle blanket and a leather saddle with a raised front and back.
	g.box(Vector3i(1, 8, 16), Vector3i(6, 14, 16), VoxelPalette.Base.TRIBE_RED, 3, 0)
	g.box(Vector3i(2, 9, 17), Vector3i(5, 13, 17), VoxelPalette.Base.WOOD, 4, 0)
	g.box(Vector3i(2, 9, 18), Vector3i(5, 9, 18), VoxelPalette.Base.WOOD, 5, 0)
	g.box(Vector3i(2, 13, 18), Vector3i(5, 13, 18), VoxelPalette.Base.WOOD, 5, 0)
	return g


func _neck_head_grid() -> VoxelGrid:
	var g := _new_grid(2)
	# Neck rising forward, head angled down, black muzzle, ears, eyes, black mane.
	g.pole(Vector3(4.0, 4.5, 14.5), Vector3(4.0, 1.5, 22.0), 3.6, COAT, COAT_SHADE, 0)
	g.pole(Vector3(4.0, 1.5, 22.0), Vector3(4.0, -3.5, 19.5), 3.0, COAT, COAT_SHADE, 0)
	g.box(Vector3i(3, -5, 18), Vector3i(4, -4, 20), DARK, 2, 0)
	g.box(Vector3i(2, 1, 24), Vector3i(2, 1, 25), COAT, COAT_SHADE - 1, 0)
	g.box(Vector3i(5, 1, 24), Vector3i(5, 1, 25), COAT, COAT_SHADE - 1, 0)
	g.set_voxel(Vector3i(2, -1, 21), DARK, 1, 0)
	g.set_voxel(Vector3i(5, -1, 21), DARK, 1, 0)
	g.pole(Vector3(4.0, 5.0, 17.0), Vector3(4.0, 2.4, 24.3), 1.8, DARK, 2, 0)
	g.box(Vector3i(3, 0, 24), Vector3i(4, 0, 25), DARK, 2, 0)
	# Bridle: leather strap around the muzzle and cheek.
	g.box(Vector3i(2, -3, 19), Vector3i(5, -3, 19), VoxelPalette.Base.WOOD, 4, 0)
	return g


func _tail_grid() -> VoxelGrid:
	var g := _new_grid(3)
	g.pole(Vector3(4.0, 20.5, 14.0), Vector3(4.0, 23.5, 7.5), 2.2, DARK, 2, 0)
	return g


func _thigh_grid(x0: int, y0: int) -> VoxelGrid:
	var g := _new_grid(10 + x0 * 3 + y0)
	g.box(Vector3i(x0, y0, 5), Vector3i(x0 + 1, y0 + 1, 8), COAT, COAT_SHADE, 0)
	return g


func _shin_grid(x0: int, y0: int) -> VoxelGrid:
	var g := _new_grid(40 + x0 * 3 + y0)
	g.box(Vector3i(x0, y0, 1), Vector3i(x0 + 1, y0 + 1, 4), DARK, 2, 0)
	g.box(Vector3i(x0, y0, 0), Vector3i(x0 + 1, y0 + 1, 0), DARK, 0, 0)
	return g
