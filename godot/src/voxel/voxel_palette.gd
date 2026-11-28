class_name VoxelPalette
extends RefCounted
## Voxelonia colour palette: 16 base colours x 8 shades (dark -> light).
##
## Values mirror the project's MagicaVoxel palette generator (make_palette.py):
## shade factors below 1.0 darken the base, factors above 1.0 blend towards white.

## Base colours, in palette order (the enum value is the base index).
enum Base {
	STRAW, STRAW_DRY, GRASS, EARTH, STONE, WOOD, HIDE, BONE,
	TRIBE_RED, SNOW, SUNLIGHT, SHADOW, WATER, OCHRE, BLUE, GREEN,
}

## Number of shades per base colour.
const SHADE_COUNT: int = 8
## Shade index that equals the unmodified base colour.
const SHADE_BASE: int = 4
## Number of base colours.
const BASE_COUNT: int = 16

const BASE_HEX: PackedStringArray = [
	"#C9A54E", "#A8893F", "#7A8D42", "#7A5C3E", "#8C8A82", "#6E4A2E", "#A07850", "#D8CFC0",
	"#A63D2F", "#E8ECEF", "#FFE3B8", "#2E3A4A", "#4F7F86", "#C08A2E", "#3E5C9A", "#2F6B4F",
]
const SHADE_FACTORS: PackedFloat32Array = [0.55, 0.68, 0.8, 0.9, 1.0, 1.08, 1.16, 1.25]

const _BYTE_MAX: float = 255.0

static var _cache: Array[Color] = []


## Returns the flat palette index (0..127) of `base` at `shade` (shade is clamped to 0..7).
static func index_of(base: int, shade: int) -> int:
	return clampi(base, 0, BASE_COUNT - 1) * SHADE_COUNT + clampi(shade, 0, SHADE_COUNT - 1)


## Returns the base colour index of a flat palette index.
static func base_of(index: int) -> int:
	return index / SHADE_COUNT


## Returns the shade (0..7) of a flat palette index.
static func shade_of(index: int) -> int:
	return index % SHADE_COUNT


## Returns the colour of `base` at `shade` (0 = darkest, 7 = lightest; clamped).
static func color(base: int, shade: int) -> Color:
	return color_from_index(index_of(base, shade))


## Returns the colour of a flat palette index (0..127).
static func color_from_index(index: int) -> Color:
	if _cache.is_empty():
		_build_cache()
	return _cache[clampi(index, 0, BASE_COUNT * SHADE_COUNT - 1)]


static func _build_cache() -> void:
	for hex: String in BASE_HEX:
		for factor: float in SHADE_FACTORS:
			_cache.append(_shade_color(hex, factor))


static func _shade_color(hex: String, factor: float) -> Color:
	var c := Color.html(hex)
	var channels: Array[float] = [c.r * _BYTE_MAX, c.g * _BYTE_MAX, c.b * _BYTE_MAX]
	var out: Array[float] = []
	for v: float in channels:
		var raw: float = roundf(v)
		var shaded: float = raw * factor if factor < 1.0 else raw + (_BYTE_MAX - raw) * (factor - 1.0)
		out.append(_round_half_even(shaded) / _BYTE_MAX)
	return Color(out[0], out[1], out[2])


## Rounds like Python round() (ties go to the even integer) to match the generator.
static func _round_half_even(value: float) -> float:
	var lower: float = floorf(value)
	if value - lower == 0.5:
		return lower if int(lower) % 2 == 0 else lower + 1.0
	return roundf(value)
