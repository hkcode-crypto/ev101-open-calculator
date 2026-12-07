// Account identities stay separate across linked 500EV / 1000EV modules.
const PLANS = {
  "500EV": { nodes: ["MAIN"], children: {}, families: [], zones: ["MAIN"], labels: { MAIN: "S 戶口" } },
  "1000EV": { nodes: ["MAIN", "A", "B"], children: { MAIN: ["A", "B"] }, families: [["MAIN", "A", "B"]], zones: ["A", "B"], labels: {} },
  "1500EV": { nodes: ["MAIN", "A", "A1", "A2"], children: { MAIN: ["A"], A: ["A1", "A2"] }, families: [["A", "A1", "A2"]], zones: ["MAIN", "A1", "A2"], labels: { MAIN: "S 戶口", A: "X 戶口", A1: "X1 戶口", A2: "X2 戶口" } },
  "2000EV": { nodes: ["MAIN", "A", "B", "X", "X1", "X2"], children: { MAIN: ["A", "B"], A: ["X"], X: ["X1", "X2"] }, families: [["MAIN", "A", "B"], ["X", "X1", "X2"]], zones: ["A", "B", "X1", "X2"], labels: {} },
  "2500EV": { nodes: ["MAIN", "A", "A1", "A2", "B", "B1", "B2"], children: { MAIN: ["A", "B"], A: ["A1", "A2"], B: ["B1", "B2"] }, families: [["A", "A1", "A2"], ["B", "B1", "B2"]], zones: ["MAIN", "A1", "A2", "B1", "B2"], labels: { MAIN: "S 戶口", A: "X 戶口", A1: "X1 戶口", A2: "X2 戶口", B: "M 戶口", B1: "M1 戶口", B2: "M2 戶口" } },
  "3000EV": { nodes: ["MAIN", "A", "B", "X", "X1", "X2", "M", "M1", "M2"], children: { MAIN: ["A", "B"], A: ["X"], B: ["M"], X: ["X1", "X2"], M: ["M1", "M2"] }, families: [["MAIN", "A", "B"], ["X", "X1", "X2"], ["M", "M1", "M2"]], zones: ["A", "B", "X1", "X2", "M1", "M2"], labels: {} },
};
export default PLANS;
