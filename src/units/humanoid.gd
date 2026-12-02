class_name Humanoid
extends Node3D
## Voxel humanoid built from separate parts on pivots, with a procedural walk.
##
## All human units share this skeleton (hips, knees, shoulders, neck) and the same
## 18-voxel height, so one walk cycle serves them all. A unit differs only in the
## voxel grids its subclass builds (override the `_*_grid` functions) and in a few
## colours / swing settings (override `_configure`).
## Grid space is Z up with the front at -Y (it maps to Godot +Z, like VoxelMesher).
## The walk is driven by how far the node really moved since the last frame, so the
## feet do not slide: move the node from outside and the legs follow.
## The default grids are the male villager of art/sheets/unit-villager-male.jpg.

const VOXEL_SIZE: float = 0.1

## Pivot points in grid space (voxel-edge coordinates).
const HIP_NEG: Vector3 = Vector3(2.0, 1.0, 5.0)
const HIP_POS: Vector3 = Vector3(4.0, 1.0, 5.0)
const KNEE_Z: float = 3.0
const SHOULDER_NEG: Vector3 = Vector3(-1.0, 1.0, 12.0)
const SHOULDER_POS: Vector3 = Vector3(7.0, 1.0, 12.0)
const NECK: Vector3 = Vector3(3.0, 1.5, 13.0)
## Grid point that sits on the node origin (between the feet).
const FEET_CENTER: Vector3 = Vector3(3.0, 1.0, 0.0)
## Height of the hips above the feet, in metres.
const HIP_HEIGHT: float = 0.5

# Walk tuning (radians, metres).
## Distance covered by one step (half a walk cycle).
const STEP_LENGTH: float = 0.55
const THIGH_SWING: float = 0.5
const KNEE_BEND: float = 0.8
const ARM_SWING: float = 0.45
## Arms trail the legs slightly: this is what makes the swing feel loose, not robotic.
const ARM_LAG: float = 0.35
const ARM_SPREAD: float = 0.12
const BOB_HEIGHT: float = 0.035
const SWAY: float = 0.04
const LEAN: float = 0.07
const HEAD_COUNTER: float = 0.5
## Speed (m/s) above which the unit counts as walking.
const WALK_SPEED_THRESHOLD: float = 0.05
## How fast the walk pose blends in and out (per second).
const BLEND_RATE: float = 6.0
const BREATH_RATE: float = 2.2
const BREATH_HEIGHT: float = 0.006

# Seated pose (riders): thighs forward and out around the horse, knees bent.
const SEATED_THIGH: float = 0.95
const SEATED_SPREAD: float = 0.55
const SEATED_KNEE: float = 0.9
const SEATED_ARM: float = 0.55

## Walk cycle phase in radians; one full turn is two steps.
var phase: float = 0.0
## 0 = standing, 1 = full walk pose.
var walk_amount: float = 0.0
## A seated unit holds the riding pose instead of walking.
var seated: bool = false
## Arm swing multipliers; a hand that holds a spear or a shield swings less.
var arm_swing_neg: float = 1.0
var arm_swing_pos: float = 1.0

# Colours, overridable in `_configure` (defaults: the male villager).
var skin_base: int = VoxelPalette.Base.HIDE
var skin_shade: int = 6
var tunic_base: int = VoxelPalette.Base.STONE
var tunic_shade: int = 3
var fur_base: int = VoxelPalette.Base.STONE
var fur_shade: int = 6
var hair_base: int = VoxelPalette.Base.EARTH
var hair_shade: int = 3
var belt_base: int = VoxelPalette.Base.STRAW_DRY
var band_base: int = VoxelPalette.Base.TRIBE_RED

var _seed: int = 1
var _body: Node3D
var _head: Node3D
var _hip_neg: Node3D
var _hip_pos: Node3D
var _knee_neg: Node3D
var _knee_pos: Node3D
var _arm_neg: Node3D
var _arm_pos: Node3D
var _last_position: Vector3
var _time: float = 0.0


func _ready() -> void:
	_configure()
	_build()
	_last_position = global_position


func _process(delta: float) -> void:
	if seated:
		_time += delta
		_apply_pose()
		return
	var moved := global_position - _last_position
	moved.y = 0.0
	_last_position = global_position
	advance(moved.length(), delta)


## Advances the animation by `distance` metres walked during `delta` seconds.
## Separate from _process so tests and other systems can drive it directly.
func advance(distance: float, delta: float) -> void:
	_time += delta
	var speed: float = distance / delta if delta > 0.0 else 0.0
	var target: float = 1.0 if speed > WALK_SPEED_THRESHOLD else 0.0
	walk_amount = move_toward(walk_amount, target, BLEND_RATE * delta)
	phase = fmod(phase + distance / STEP_LENGTH * PI, TAU)
	_apply_pose()


## Height offset of the body for a given phase: highest when the legs pass each
## other, lowest when they are spread (cos(2*phase) is 1 at passing, -1 at spread).
static func bob_offset(walk_phase: float) -> float:
	return BOB_HEIGHT * (cos(2.0 * walk_phase) + 1.0) * 0.5


## Override to set colours and swing multipliers before the model is built.
func _configure() -> void:
	pass


func _apply_pose() -> void:
	if _body == null:
		return
	if seated:
		_apply_seated_pose()
		return
	var w: float = walk_amount
	var s: float = sin(phase)
	var c: float = cos(phase)
	var arm: float = sin(phase - ARM_LAG)
	# Legs: forward swing is a negative X rotation; the knee bends only while the
	# leg swings forward, so the foot clears the ground.
	_hip_neg.rotation = Vector3(-THIGH_SWING * s * w, 0.0, 0.0)
	_hip_pos.rotation = Vector3(THIGH_SWING * s * w, 0.0, 0.0)
	_knee_neg.rotation.x = KNEE_BEND * maxf(0.0, c) * w
	_knee_pos.rotation.x = KNEE_BEND * maxf(0.0, -c) * w
	# Arms swing against the leg on the same side.
	_arm_pos.rotation = Vector3(-ARM_SWING * arm * w * arm_swing_pos, 0.0, ARM_SPREAD)
	_arm_neg.rotation = Vector3(ARM_SWING * arm * w * arm_swing_neg, 0.0, -ARM_SPREAD)
	# Body: bob, weight shift and a slight forward lean; the head stays steadier.
	var breath: float = BREATH_HEIGHT * sin(_time * BREATH_RATE) * (1.0 - w)
	_body.position.y = bob_offset(phase) * w + breath
	_body.rotation.z = SWAY * s * w
	_body.rotation.x = LEAN * w
	_head.rotation.x = -LEAN * HEAD_COUNTER * w
	_head.rotation.z = -SWAY * HEAD_COUNTER * s * w


func _apply_seated_pose() -> void:
	_hip_neg.rotation = Vector3(-SEATED_THIGH, 0.0, -SEATED_SPREAD)
	_hip_pos.rotation = Vector3(-SEATED_THIGH, 0.0, SEATED_SPREAD)
	_knee_neg.rotation.x = SEATED_KNEE
	_knee_pos.rotation.x = SEATED_KNEE
	_arm_neg.rotation = Vector3(-SEATED_ARM * arm_swing_neg, 0.0, -ARM_SPREAD)
	_arm_pos.rotation = Vector3(-SEATED_ARM * arm_swing_pos, 0.0, ARM_SPREAD)
	_body.position.y = BREATH_HEIGHT * sin(_time * BREATH_RATE)
	_body.rotation = Vector3.ZERO
	_head.rotation = Vector3.ZERO


# -- model ---------------------------------------------------------------------
func _build() -> void:
	var model := Node3D.new()
	model.name = "Model"
	model.position = -_g(FEET_CENTER)
	add_child(model)
	_body = _pivot(model, "Body", FEET_CENTER, Vector3.ZERO)
	_add_mesh(_body, _torso_grid(), FEET_CENTER)
	_head = _pivot(_body, "Head", NECK, FEET_CENTER)
	_add_mesh(_head, _head_grid(), NECK)
	_arm_neg = _pivot(_body, "ArmNeg", SHOULDER_NEG, FEET_CENTER)
	_add_mesh(_arm_neg, _arm_grid(-2), SHOULDER_NEG)
	_arm_pos = _pivot(_body, "ArmPos", SHOULDER_POS, FEET_CENTER)
	_add_mesh(_arm_pos, _arm_grid(6), SHOULDER_POS)
	_hip_neg = _pivot(_body, "HipNeg", HIP_NEG, FEET_CENTER)
	_add_mesh(_hip_neg, _thigh_grid(1), HIP_NEG)
	var knee_neg := Vector3(HIP_NEG.x, HIP_NEG.y, KNEE_Z)
	_knee_neg = _pivot(_hip_neg, "KneeNeg", knee_neg, HIP_NEG)
	_add_mesh(_knee_neg, _shin_grid(1), knee_neg)
	_hip_pos = _pivot(_body, "HipPos", HIP_POS, FEET_CENTER)
	_add_mesh(_hip_pos, _thigh_grid(3), HIP_POS)
	var knee_pos := Vector3(HIP_POS.x, HIP_POS.y, KNEE_Z)
	_knee_pos = _pivot(_hip_pos, "KneePos", knee_pos, HIP_POS)
	_add_mesh(_knee_pos, _shin_grid(3), knee_pos)
	_apply_pose()


## Grid point -> Godot local position (metres), same axis mapping as VoxelMesher.
static func _g(p: Vector3) -> Vector3:
	return Vector3(p.x, p.z, -p.y) * VOXEL_SIZE


func _pivot(parent: Node3D, pivot_name: String, at: Vector3, parent_at: Vector3) -> Node3D:
	var n := Node3D.new()
	n.name = pivot_name
	n.position = _g(at) - _g(parent_at)
	parent.add_child(n)
	return n


## Parts are modelled in absolute grid coordinates; shifting the mesh back by its
## pivot makes the pivot node the rotation centre.
func _add_mesh(pivot: Node3D, grid: VoxelGrid, at: Vector3) -> void:
	var mi := MeshInstance3D.new()
	mi.mesh = VoxelMesher.build_mesh(grid, VOXEL_SIZE)
	mi.position = -_g(at)
	pivot.add_child(mi)


func _new_grid(salt: int) -> VoxelGrid:
	return VoxelGrid.new(_seed * 101 + salt)


## Replaces a fraction of the voxels by another colour (weathering, patina).
func _speckle(g: VoxelGrid, base: int, shade: int, chance: float) -> void:
	for p: Vector3i in g.cells.keys():
		if g.rng.randf() < chance:
			g.set_voxel(p, base, shade, 0)


# -- default grids (male villager); subclasses override what differs --------------
func _torso_grid() -> VoxelGrid:
	var g := _new_grid(1)
	# Skirt (z 4..7) with a ragged lower edge, straw belt on top.
	g.box(Vector3i(0, 0, 5), Vector3i(5, 2, 7), tunic_base, tunic_shade, 1)
	for x in range(6):
		if x % 2 == 0:
			g.set_voxel(Vector3i(x, 0, 4), tunic_base, tunic_shade - 1, 1)
			g.set_voxel(Vector3i(x, 2, 4), tunic_base, tunic_shade - 1, 1)
	g.box(Vector3i(0, 0, 7), Vector3i(5, 2, 7), belt_base, 3, 0)
	g.set_voxel(Vector3i(2, -1, 7), belt_base, 2, 0)
	g.set_voxel(Vector3i(2, -1, 6), belt_base, 2, 0)
	# Chest: bare skin, tunic rising diagonally over the +X shoulder.
	g.box(Vector3i(0, 0, 8), Vector3i(5, 2, 11), skin_base, skin_shade, 0)
	for z in range(8, 12):
		var from_x: int = z - 9
		for x in range(maxi(0, from_x), 6):
			for y in range(3):
				g.set_voxel(Vector3i(x, y, z), tunic_base, tunic_shade, 1)
	# Fur pelt draped on the +X shoulder.
	g.box(Vector3i(3, -1, 11), Vector3i(5, 3, 12), fur_base, fur_shade, 1)
	g.box(Vector3i(4, -1, 9), Vector3i(5, -1, 10), fur_base, fur_shade - 1, 1)
	# Neck.
	g.box(Vector3i(2, 1, 12), Vector3i(3, 1, 12), skin_base, skin_shade - 1, 0)
	return g


func _head_grid() -> VoxelGrid:
	var g := _new_grid(2)
	g.box(Vector3i(1, 0, 13), Vector3i(4, 3, 16), skin_base, skin_shade, 0)
	# Hair: top, back, sides and a short fringe; bun at the back of the crown.
	g.box(Vector3i(1, 0, 16), Vector3i(4, 3, 16), hair_base, hair_shade, 1)
	g.box(Vector3i(1, 3, 13), Vector3i(4, 3, 16), hair_base, hair_shade, 1)
	for z in range(14, 17):
		for y in [1, 2]:
			g.set_voxel(Vector3i(1, y, z), hair_base, hair_shade, 1)
			g.set_voxel(Vector3i(4, y, z), hair_base, hair_shade, 1)
	g.box(Vector3i(2, 3, 17), Vector3i(3, 4, 17), hair_base, hair_shade - 1, 0)
	g.box(Vector3i(2, 4, 16), Vector3i(3, 4, 16), hair_base, hair_shade - 1, 0)
	_face(g)
	return g


## Dark eyes, brow and jaw shadow on the front (y = 0) of the head.
func _face(g: VoxelGrid) -> void:
	g.set_voxel(Vector3i(2, 0, 14), VoxelPalette.Base.SHADOW, 2, 0)
	g.set_voxel(Vector3i(3, 0, 14), VoxelPalette.Base.SHADOW, 2, 0)
	g.box(Vector3i(2, 0, 15), Vector3i(3, 0, 15), hair_base, hair_shade + 1, 0)
	g.box(Vector3i(1, 0, 13), Vector3i(4, 0, 13), skin_base, skin_shade - 1, 0)


## Arm hanging from the shoulder; `x0` is its left-most cell (-2 left, 6 right).
func _arm_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(3 + x0)
	g.box(Vector3i(x0, 0, 7), Vector3i(x0 + 1, 1, 11), skin_base, skin_shade, 0)
	g.box(Vector3i(x0, 0, 6), Vector3i(x0 + 1, 1, 6), skin_base, skin_shade - 1, 0)
	if x0 > 0:
		g.box(Vector3i(x0, 0, 10), Vector3i(x0 + 1, 1, 10), band_base, 3, 0)
	return g


func _thigh_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(10 + x0)
	g.box(Vector3i(x0, 0, 3), Vector3i(x0 + 1, 1, 4), skin_base, skin_shade, 0)
	return g


func _shin_grid(x0: int) -> VoxelGrid:
	var g := _new_grid(20 + x0)
	g.box(Vector3i(x0, 0, 1), Vector3i(x0 + 1, 1, 2), skin_base, skin_shade, 0)
	# Foot with the toe pointing forward (-Y).
	g.box(Vector3i(x0, -1, 0), Vector3i(x0 + 1, 1, 0), skin_base, skin_shade - 1, 0)
	return g
