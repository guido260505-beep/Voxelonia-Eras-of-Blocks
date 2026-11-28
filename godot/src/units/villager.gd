class_name Villager
extends Humanoid
## Male villager (art/sheets/unit-villager-male.jpg): bare chest, grey hide tunic over
## one shoulder with a fur pelt, straw belt, red armband. The default Humanoid look.


## Creates a villager; `villager_seed` varies the small shade differences.
static func create(villager_seed: int = 1) -> Villager:
	var v := Villager.new()
	v._seed = villager_seed
	return v
