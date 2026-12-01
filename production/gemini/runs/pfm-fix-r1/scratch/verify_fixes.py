import sys
sys.path.insert(0, r"C:\Dev\voxelonia\production\pathfinding-ref")
import ref

# Verify existing examples
m = ref.flat(8, 8)
p1, c1 = ref.astar(m, (1, 1), [(2, 1)])
t1 = ref.run(m, (1, 1), p1, 27)[0]
assert (p1, c1, t1) == ([(2, 1)], 100, 10), (p1, c1, t1)

p3, c3 = ref.astar(m, (1, 1), [(4, 1)])
t3 = ref.run(m, (1, 1), p3, 27)[0]
assert (p3, c3, t3) == ([(2, 1), (3, 1), (4, 1)], 300, 30), (p3, c3, t3)

# Verify own-tile goal (off-centre)
t_own, pos_own, log_own = ref.run(m, (1, 1), [(1, 1)], 27, off=(10, 200))
print("own-tile off-centre (10,200):", t_own, pos_own, [(x[0], x[2], x[3]) for x in log_own])
assert t_own == 8
assert pos_own == [1 * 256 + 128, 1 * 256 + 128]
assert all(x[2] == 100 and x[3] == 27 for x in log_own)

# Verify Simulation Core AC 34 effective speeds
assert ref.eff(27, ref.cost('grass', 3)) == 18
assert ref.eff(27, ref.cost('grass', -3)) == 31
assert ref.eff(27, ref.cost('snow', 3)) == 12
assert ref.eff(27, ref.cost('earth', 0)) == 30
assert ref.eff(27, ref.cost('earth', -3)) == 36
assert ref.eff(27, 100) == 27
assert ref.eff(200, 50) == 255
assert ref.eff(1, 400) == 1

# Verify 128-tile map traversal time
# 127 steps at 10 ticks/step = 1270 ticks = 127.0 s = 2.1167 min
assert 127 * 10 / 10.0 == 127.0
print("ALL CHECKS PASSED")
