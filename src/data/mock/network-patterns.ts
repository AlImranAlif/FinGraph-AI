import { networkExplorerEdges } from "@/data/mock/network-graph";
import { transactions } from "@/data/mock/transactions";

export type NetworkPatternId = "circular" | "shared-intermediary" | "rapid-movement" | "transaction-splitting" | "suspicious-community";

export type NetworkPatternStep = {
  source: string;
  target: string;
  transactionIds: string[];
  edgeId: string;
};

export type NetworkPattern = {
  id: NetworkPatternId;
  label: string;
  explanation: string;
  demoRule: string;
  entityIds: string[];
  steps: NetworkPatternStep[];
  transactionIds: string[];
};

const transactionById = new Map(transactions.map((transaction) => [transaction.id, transaction]));

function step(source: string, target: string, transactionIds: string[]): NetworkPatternStep {
  const edge = networkExplorerEdges.find((relationship) => relationship.source === source && relationship.target === target);
  if (!edge) throw new Error("Missing synthetic relationship: " + source + " to " + target);
  const matchesRelationship = transactionIds.every((id) => {
    const transaction = transactionById.get(id);
    return transaction?.sender === source && transaction.receiver === target;
  });
  if (!matchesRelationship) throw new Error("Synthetic transaction does not match pattern path: " + source + " to " + target);
  return { source, target, transactionIds, edgeId: edge.id };
}

export const networkPatterns: NetworkPattern[] = [
  {
    id: "circular",
    label: "Circular transfers",
    explanation: "A directed four-wallet loop can be traced through the selected synthetic transactions. The records span different dates, so this is a relationship-path illustration and not evidence of coordinated activity.",
    demoRule: "A cycle is displayed when the directed edges return to the starting wallet without revisiting another wallet.",
    entityIds: ["WAL-1024", "WAL-1088", "WAL-1102", "WAL-0872"],
    steps: [
      step("WAL-1024", "WAL-1088", ["TXN-902481"]),
      step("WAL-1088", "WAL-1102", ["TXN-902480"]),
      step("WAL-1102", "WAL-0872", ["TXN-902466"]),
      step("WAL-0872", "WAL-1024", ["TXN-902460"]),
    ],
    transactionIds: ["TXN-902481", "TXN-902480", "TXN-902466", "TXN-902460"],
  },
  {
    id: "shared-intermediary",
    label: "Shared intermediary",
    explanation: "Two wallets have directed sample transfers involving the same agent. This highlights a shared connection, not improper conduct by the wallets or agent.",
    demoRule: "Show two wallet-to-agent relationships that share the same intermediary entity ID.",
    entityIds: ["WAL-1091", "AGT-0041", "WAL-1045"],
    steps: [
      step("WAL-1091", "AGT-0041", ["TXN-902477"]),
      step("AGT-0041", "WAL-1045", ["TXN-902467"]),
    ],
    transactionIds: ["TXN-902477", "TXN-902467"],
  },
  {
    id: "rapid-movement",
    label: "Rapid fund movement",
    explanation: "A synthetic incoming transfer to WAL-1024 is followed by an outgoing transfer 11 minutes later. Timing alone does not show why funds moved.",
    demoRule: "Pair an incoming and later outgoing transaction involving the same wallet when the elapsed sample timestamps are within two hours.",
    entityIds: ["WAL-1045", "WAL-1024", "WAL-1088"],
    steps: [
      step("WAL-1045", "WAL-1024", ["TXN-902479"]),
      step("WAL-1024", "WAL-1088", ["TXN-902481"]),
    ],
    transactionIds: ["TXN-902479", "TXN-902481"],
  },
  {
    id: "transaction-splitting",
    label: "Transaction splitting",
    explanation: "The sample contains two transfers from AGT-0041 to WAL-1091, each below the illustrative ৳15,000 threshold. They are about a month apart, so this example does not imply a short-interval split.",
    demoRule: "Illustrate a common source and recipient with at least two sample transfers, each below ৳15,000; no intent or time-window conclusion is inferred.",
    entityIds: ["AGT-0041", "WAL-1091"],
    steps: [
      step("AGT-0041", "WAL-1091", ["TXN-902459", "TXN-902471"]),
    ],
    transactionIds: ["TXN-902459", "TXN-902471"],
  },
  {
    id: "suspicious-community",
    label: "Suspicious community",
    explanation: "This connected four-wallet sample group contains several high/critical-labelled or flagged relationships and closes a directed loop. The label describes the demo visualization only; it is not a finding about the entities.",
    demoRule: "Group the predefined connected entities when at least three of their directed relationships carry a High/Critical sample label or Flagged status.",
    entityIds: ["WAL-1024", "WAL-1088", "WAL-1102", "WAL-0872"],
    steps: [
      step("WAL-1024", "WAL-1088", ["TXN-902481"]),
      step("WAL-1088", "WAL-1102", ["TXN-902480"]),
      step("WAL-1102", "WAL-0872", ["TXN-902466"]),
      step("WAL-0872", "WAL-1024", ["TXN-902460"]),
    ],
    transactionIds: ["TXN-902481", "TXN-902480", "TXN-902466", "TXN-902460"],
  },
];

export const networkPatternTransactions = transactionById;
