/** Triangles to append to a model: coordinates, and faces offset from the first new vertex. */
export interface Patch {
  vertices: number[];
  /** Three offsets into `vertices` and an ABGR colour per triangle. */
  faces: number[];
}
