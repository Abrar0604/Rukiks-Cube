# Rubik's Cube Solver

This project implements a Rubik's Cube solver using a layer-by-layer approach, leveraging graph-based pathfinding to determine move sequences.

## 1. Cube Representation

The Rubik's Cube is represented using two primary classes:

*   **`CubeLet`**: Represents a single physical piece of the cube (e.g., a corner, edge, or center piece). Each `CubeLet` has:
    *   `pos`: Its current 3D position (e.g., `(1, 1, 1)` for a corner).
    *   `startpos`: Its initial 3D position, used to identify the piece's original location.
    *   `faces`: An array of `CubeLetFace` objects attached to this `CubeLet`.

*   **`CubeLetFace`**: Represents a single colored face on a `CubeLet`. Each `CubeLetFace` has:
    *   `normal`: Its current 3D normal vector, indicating its orientation (e.g., `(0, 1, 0)` for a white face pointing upwards).
    *   `startnormal`: Its initial 3D normal vector.
    *   `color`: The color of the face (e.g., 'white', 'green').
    *   `parent`: A reference to its parent `CubeLet`.

The main `Cube` class manages a collection of all `CubeLet` and `CubeLetFace` objects, tracking the cube's overall state.

## 2. Cube Operations

Rotations are fundamental to manipulating the cube. The `Cube` class provides:

*   **`apply(rotations: string, savehistory: boolean, perspective: string)`**: Applies a sequence of space-separated rotation commands (e.g., "R U Fi"). It can adjust these rotations based on a specified `perspective` (e.g., 'F' for Front, 'R' for Right) to ensure moves are applied relative to the current view. Rotations are stored in a `history` for undo functionality.

*   **`rot(faceNormal: Vector, turns: number)`**: The core rotation logic. It identifies all `CubeLet`s that lie on the plane defined by `faceNormal` and rotates their `pos` and their `CubeLetFace`s' `normal` vectors around that `faceNormal` by the specified `turns` (multiples of 90 degrees).

*   **`axisRotate(v: Vector, axis: Vector, turns: number)`**: A utility function that performs the actual 3D vector rotation using quaternions. This ensures accurate and consistent rotations of cubelet positions and face normals.

*   **`getReverseAction(action: string)`**: Calculates the inverse of a given move, used for the `undo` functionality.

## 3. Pathfinding Algorithm

The solver utilizes a graph-based pathfinding algorithm, specifically a variation of **Dijkstra's algorithm**, implemented in `pathfind.ts`.

*   **`Knot`**: Represents a node in the graph. In the context of the solver, a `Knot` can represent either a 3D position of a `CubeLet` or a 2D position of a `CubeLetFace` on the unfolded cube representation.
    *   Each `Knot` stores its `cost` (distance from the start node), `predecessor` (the previous `Knot` in the shortest path), and `usedEdge` (the edge taken to reach this `Knot`).

*   **`Edge`**: Represents a transition between two `Knot`s. An `Edge` stores:
    *   `target`: The `Knot` it leads to.
    *   `cost`: The "weight" of the edge, typically the number of individual moves in the composite action it represents.
    *   `data`: The actual composite action string (e.g., "R U Ri").

*   **`pathfind(start: Knot, dest: Knot, graph: Knot[])`**: This function finds the shortest path (in terms of total move cost) from a `start` `Knot` to a `dest` `Knot` within a given `graph` of `Knot`s.
    *   It maintains a `frontier` (nodes to visit) and an `explored` set (nodes already visited).
    *   It iteratively selects the `Knot` with the smallest known cost from the `frontier`, updates the costs of its neighbors, and adds them to the `frontier` if a shorter path is found.
    *   Once the `dest` `Knot` is reached, `traceback` reconstructs the sequence of `Edge`s (and thus the actions) that form the shortest path.

## 4. Solving Algorithm (`gensolve`)

The `gensolve` function in `cube.ts` implements a standard **layer-by-layer (LBL) method** to solve the Rubik's Cube. This method breaks down the complex problem into a series of simpler, sequential sub-problems.

Each step typically involves:
1.  **`generateGraph`**: Creating a specialized graph for the current sub-problem. Nodes represent relevant cubelet/face positions, and edges represent pre-defined "composite" actions (sequences of moves) that are useful for that specific step.
2.  **`pathfind2d` or `pathfind3d`**: Using the pathfinding algorithm to find the optimal sequence of composite actions to move a specific piece from its current (misplaced) location to its target (correct) location.
3.  **`apply`**: Executing the found sequence of moves on the cube.

The steps are:

1.  **Solve White Edges**: Places the four white edge pieces into their correct positions around the white center.
2.  **Solve White Corners**: Places the four white corner pieces, completing the first layer.
3.  **Solve Middle Layer Edges**: Places the four edge pieces of the middle layer.
4.  **Orient Last Layer Cross (Yellow Cross)**: Orients the yellow edges on the top face to form a cross. This step uses pattern detection (`detect`) and specific algorithms rather than general pathfinding.
5.  **Position Last Layer Edges**: Swaps the last layer edges to their correct positions.
6.  **Position Last Layer Corners**: Swaps the last layer corners to their correct positions.
7.  **Orient Last Layer Corners**: Orients the last layer corners so that all faces are correctly colored.

## 5. Time Complexity and Efficiency

For a fixed-size Rubik's Cube (3x3x3), the time complexity of the solver is remarkably efficient:

*   **Cube Operations (Rotations)**: Operations like `apply` and `rot` involve iterating through a constant maximum number of cubelets (26) and faces (54) and performing constant-time vector/quaternion math. Thus, these operations are **O(1)**.

*   **`generateGraph`**: This function iterates through a fixed number of cubelets/faces and a fixed, small set of pre-defined composite actions. The resulting graph (number of nodes `V` and edges `E`) is also constant for a 3x3x3 cube. Therefore, graph generation is effectively **O(1)**.

*   **`pathfind` (Dijkstra's Implementation)**: The current implementation of Dijkstra's algorithm uses a linear scan to find the minimum cost node in the `frontier` array. This leads to a theoretical worst-case time complexity of **O(V^2)**, where `V` is the number of vertices (knots) in the graph.
    *   However, for the Rubik's Cube, `V` is a small constant (e.g., 54 for 2D face graphs, 26 for 3D cubelet graphs). Thus, `V^2` is also a small constant (e.g., `54^2 = 2916`). In practice, this is extremely fast and effectively **O(1)**.
    *   (Note: A more optimized Dijkstra's using a min-priority queue would achieve `O(E + V log V)`, but for these small constant graph sizes, the difference is negligible.)

*   **`gensolve` (Overall Solver)**: The `gensolve` function executes a fixed sequence of 7 main steps. Each step involves constant-time operations like `generateGraph`, `pathfind`, `apply`, and `detect` (which also operates on fixed-size patterns). Even the loops within steps (e.g., for orienting corners) are bounded by a small, constant number of iterations (e.g., at most 4 corners, at most 2 rotations per corner). Therefore, the overall time complexity of the `gensolve` function is **O(1)**.

**Efficiency Summary:**

The solver is highly efficient for a 3x3x3 Rubik's Cube because:

*   The problem space is finite and small.
*   All core operations (rotations, graph generation, pathfinding) are performed on data structures of constant, small size.
*   The layer-by-layer approach systematically reduces the problem, making each sub-problem tractable.
*   The use of pre-computed "composite" actions significantly prunes the search space for pathfinding, making it very quick to find solutions for each step.

While this solver does not aim to find the *shortest possible* solution (a "God's Algorithm" solution), it reliably finds a solution in a very short, constant amount of time, making it practical and efficient for its purpose.# Rukiks-Cube
