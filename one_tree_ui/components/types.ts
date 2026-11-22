export interface Branch {
  id: string;
  title: string;
}

export interface StepSubstep {
  id: string;
  text: string;
  completed: boolean;
}

export interface StepNode {
  id: string;
  branchId: string;
  title: string;
  shortDescription: string;
  completed: boolean;
  notes: string;
  markdownContent: string;
  resources: string[];
  substeps: StepSubstep[];
  x: number;
  y: number;
}

export interface RelationshipEdge {
  id: string;
  from: string;
  to: string;
}

export interface UserObjective {
  id: string;
  title: string;
  targetBranch: string;
  requiredNodes: string[];
}
