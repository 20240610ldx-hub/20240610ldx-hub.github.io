export interface Neighborhood {
  id: string;
  label: string;
  pupils: number;
  distances: Record<string, number>;
}

export interface School {
  id: string;
  label: string;
}

export interface SchoolAssignment {
  neighborhood: Neighborhood;
  school: School;
  distance: number;
}

export const SCHOOLS: School[] = [
  { id: "north", label: "北校" },
  { id: "central", label: "中校" },
  { id: "east", label: "东校" },
];

export const NEIGHBORHOODS: Neighborhood[] = [
  { id: "nw", label: "西北街", pupils: 120, distances: { north: 0.9, central: 2.2, east: 3.5 } },
  { id: "n", label: "北门里", pupils: 80, distances: { north: 1.1, central: 1.5, east: 2.9 } },
  { id: "w", label: "西市口", pupils: 160, distances: { north: 1.7, central: 1.6, east: 3.1 } },
  { id: "m", label: "中街", pupils: 210, distances: { north: 2.1, central: 0.7, east: 1.8 } },
  { id: "e", label: "东堤", pupils: 140, distances: { north: 3.0, central: 1.7, east: 0.8 } },
  { id: "s", label: "南关", pupils: 190, distances: { north: 2.8, central: 1.6, east: 1.9 } },
];

export const scenarios: Record<string, string[]> = {
  all: ["north", "central", "east"],
  closeNorth: ["central", "east"],
  closeCentral: ["north", "east"],
  closeEast: ["north", "central"],
  centralOnly: ["central"],
};

export function assignSchools(neighborhoods: Neighborhood[], schools: School[], open: string[]): SchoolAssignment[] {
  const available = schools.filter((school) => open.includes(school.id));
  if (!available.length) throw new Error("At least one school must remain open");
  return neighborhoods.map((neighborhood) => {
    const school = available.reduce((best, candidate) =>
      neighborhood.distances[candidate.id] < neighborhood.distances[best.id] ? candidate : best,
    available[0]);
    return { neighborhood, school, distance: neighborhood.distances[school.id] };
  });
}

export function schoolStats(assignments: SchoolAssignment[]) {
  const pupils = assignments.reduce((sum, row) => sum + row.neighborhood.pupils, 0);
  const pupilKm = assignments.reduce((sum, row) => sum + row.neighborhood.pupils * row.distance, 0);
  return {
    pupils,
    pupilKm,
    weightedMean: pupilKm / pupils,
    longest: Math.max(...assignments.map((row) => row.distance)),
  };
}
