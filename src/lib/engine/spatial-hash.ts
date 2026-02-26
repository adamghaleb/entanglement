// ============================================================================
// Spatial Hash Grid — O(1) amortized collision lookups
// Based on Matthias Müller's optimized spatial hashing paper
// ============================================================================

import type { Vec2, ParticleId, Particle } from "./types";

export class SpatialHash {
  private cellSize: number;
  private invCellSize: number;
  private grid: Map<number, Set<ParticleId>>;

  constructor(cellSize: number) {
    this.cellSize = cellSize;
    this.invCellSize = 1 / cellSize;
    this.grid = new Map();
  }

  /** Clear the entire grid. Call each frame before re-inserting. */
  clear(): void {
    this.grid.clear();
  }

  /** Hash a cell coordinate to a single integer key.
   *  Using large prime multiplication for minimal collisions. */
  private hashKey(cx: number, cy: number): number {
    // Optimized hash function from Matthias Müller (2003)
    // h(x,y) = (x * p1 xor y * p2) mod tableSize
    // We use bitwise ops for speed, no table size limit needed with Map
    return ((cx * 73856093) ^ (cy * 19349663)) | 0;
  }

  /** Get cell coords for a world position */
  private cellCoords(x: number, y: number): [number, number] {
    return [Math.floor(x * this.invCellSize), Math.floor(y * this.invCellSize)];
  }

  /** Insert a particle into the grid */
  insert(particle: Particle): void {
    const [cx, cy] = this.cellCoords(particle.pos.x, particle.pos.y);
    const key = this.hashKey(cx, cy);
    let cell = this.grid.get(key);
    if (!cell) {
      cell = new Set();
      this.grid.set(key, cell);
    }
    cell.add(particle.id);
  }

  /** Query all particle IDs near a position within a radius.
   *  Returns a Set of ParticleIds in neighboring cells. */
  queryRadius(x: number, y: number, radius: number): Set<ParticleId> {
    const result = new Set<ParticleId>();

    // Determine cell range that covers the query circle
    const minCx = Math.floor((x - radius) * this.invCellSize);
    const maxCx = Math.floor((x + radius) * this.invCellSize);
    const minCy = Math.floor((y - radius) * this.invCellSize);
    const maxCy = Math.floor((y + radius) * this.invCellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = this.hashKey(cx, cy);
        const cell = this.grid.get(key);
        if (cell) {
          for (const id of cell) {
            result.add(id);
          }
        }
      }
    }

    return result;
  }

  /** Get all particles in the same cell as a position */
  queryCell(x: number, y: number): Set<ParticleId> {
    const [cx, cy] = this.cellCoords(x, y);
    const key = this.hashKey(cx, cy);
    return this.grid.get(key) || new Set();
  }

  /** Query neighboring particles for a specific particle, including adjacent cells */
  queryNeighbors(pos: Vec2, radius: number): Set<ParticleId> {
    return this.queryRadius(pos.x, pos.y, radius);
  }

  /** Get stats for debugging */
  getStats(): { totalCells: number; maxCellSize: number; avgCellSize: number } {
    let maxSize = 0;
    let totalItems = 0;
    for (const cell of this.grid.values()) {
      maxSize = Math.max(maxSize, cell.size);
      totalItems += cell.size;
    }
    return {
      totalCells: this.grid.size,
      maxCellSize: maxSize,
      avgCellSize: this.grid.size > 0 ? totalItems / this.grid.size : 0,
    };
  }

  /** Resize cell size (e.g., when particle radii change) */
  resize(newCellSize: number): void {
    this.cellSize = newCellSize;
    this.invCellSize = 1 / newCellSize;
    this.clear();
  }
}
