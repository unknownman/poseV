/**
 * Bone Hierarchy Utilities
 * Traverse and analyze skeleton bone structure
 */

import type { SkeletonRig, HierarchyNode, BoneInfo } from './types.js';

/**
 * Build a hierarchy tree from a rig
 * @returns Root node of the hierarchy tree
 */
export function buildHierarchy(rig: SkeletonRig): HierarchyNode {
  const nodeMap = new Map<string, HierarchyNode>();

  // Create nodes for all joints
  for (const joint of rig.joints) {
    nodeMap.set(joint.id, {
      jointId: joint.id,
      parent: null,
      children: [],
      depth: 0,
    });
  }

  // Build parent-child relationships
  for (const joint of rig.joints) {
    if (joint.parent) {
      const childNode = nodeMap.get(joint.id)!;
      const parentNode = nodeMap.get(joint.parent)!;

      childNode.parent = parentNode;
      parentNode.children.push(childNode);
    }
  }

  // Calculate depths
  const root = nodeMap.get(rig.rootJoint);
  if (!root) {
    throw new Error(`Root joint "${rig.rootJoint}" not found`);
  }

  const calculateDepth = (node: HierarchyNode, depth: number): void => {
    node.depth = depth;
    for (const child of node.children) {
      calculateDepth(child, depth + 1);
    }
  };

  calculateDepth(root, 0);

  return root;
}

/**
 * Get all ancestors of a joint (parents up to root)
 */
export function getAncestors(node: HierarchyNode): HierarchyNode[] {
  const ancestors: HierarchyNode[] = [];
  let current = node.parent;

  while (current) {
    ancestors.push(current);
    current = current.parent;
  }

  return ancestors;
}

/**
 * Get all descendants of a joint (all children recursively)
 */
export function getDescendants(node: HierarchyNode): HierarchyNode[] {
  const descendants: HierarchyNode[] = [];

  const traverse = (current: HierarchyNode): void => {
    for (const child of current.children) {
      descendants.push(child);
      traverse(child);
    }
  };

  traverse(node);
  return descendants;
}

/**
 * Get bone info between two connected joints
 */
export function getBoneInfo(rig: SkeletonRig, from: string, to: string): BoneInfo | null {
  const bone = rig.bones.find(([f, t]) => f === from && t === to);
  if (!bone) return null;

  return {
    from,
    to,
  };
}

/**
 * Get all bones connected to a joint
 */
export function getConnectedBones(rig: SkeletonRig, jointId: string): BoneInfo[] {
  return rig.bones
    .filter(([from, to]) => from === jointId || to === jointId)
    .map(([from, to]) => ({
      from,
      to,
    }));
}

/**
 * Get direct children of a joint
 */
export function getChildren(node: HierarchyNode): HierarchyNode[] {
  return [...node.children];
}

/**
 * Get direct parent of a joint
 */
export function getParent(node: HierarchyNode): HierarchyNode | null {
  return node.parent;
}

/**
 * Check if a joint is an ancestor of another
 */
export function isAncestor(ancestor: HierarchyNode, descendant: HierarchyNode): boolean {
  let current = descendant.parent;
  while (current) {
    if (current === ancestor) return true;
    current = current.parent;
  }
  return false;
}

/**
 * Get all joints at a specific depth
 */
export function getJointsAtDepth(root: HierarchyNode, depth: number): HierarchyNode[] {
  const result: HierarchyNode[] = [];

  const traverse = (node: HierarchyNode): void => {
    if (node.depth === depth) {
      result.push(node);
    }
    for (const child of node.children) {
      traverse(child);
    }
  };

  traverse(root);
  return result;
}

/**
 * Get maximum hierarchy depth
 */
export function getMaxDepth(root: HierarchyNode): number {
  let maxDepth = root.depth;

  const traverse = (node: HierarchyNode): void => {
    maxDepth = Math.max(maxDepth, node.depth);
    for (const child of node.children) {
      traverse(child);
    }
  };

  traverse(root);
  return maxDepth;
}

/**
 * Get all leaf nodes (joints with no children)
 */
export function getLeafNodes(root: HierarchyNode): HierarchyNode[] {
  const leaves: HierarchyNode[] = [];

  const traverse = (node: HierarchyNode): void => {
    if (node.children.length === 0) {
      leaves.push(node);
    }
    for (const child of node.children) {
      traverse(child);
    }
  };

  traverse(root);
  return leaves;
}

/**
 * Get all nodes in breadth-first order
 */
export function getBreadthFirstOrder(root: HierarchyNode): HierarchyNode[] {
  const result: HierarchyNode[] = [];
  const queue: HierarchyNode[] = [root];

  while (queue.length > 0) {
    const node = queue.shift()!;
    result.push(node);
    queue.push(...node.children);
  }

  return result;
}

/**
 * Get all nodes in depth-first order
 */
export function getDepthFirstOrder(root: HierarchyNode): HierarchyNode[] {
  const result: HierarchyNode[] = [];

  const traverse = (node: HierarchyNode): void => {
    result.push(node);
    for (const child of node.children) {
      traverse(child);
    }
  };

  traverse(root);
  return result;
}

/**
 * Find path between two joints
 * Returns null if no path exists
 */
export function findPath(
  from: HierarchyNode,
  to: HierarchyNode
): HierarchyNode[] | null {
  // If same node
  if (from === to) return [from];

  // Check if 'to' is a descendant
  const descendants = getDescendants(from);
  if (descendants.includes(to)) {
    const path: HierarchyNode[] = [from];
    let current: HierarchyNode | null = to;
    const ancestorsOfTo = getAncestors(to);

    while (current && current !== from) {
      path.unshift(current);
      current = ancestorsOfTo.find((a) => a === current?.parent) || null;
    }

    return path;
  }

  // Check if 'from' is a descendant of 'to'
  const ancestorsOfFrom = getAncestors(from);
  if (ancestorsOfFrom.includes(to)) {
    const path: HierarchyNode[] = [from];
    let current = from.parent;

    while (current && current !== to) {
      path.unshift(current);
      current = current.parent;
    }

    if (current) {
      path.unshift(to);
      return path;
    }
  }

  // Find common ancestor
  const descendantsOfFrom = [from, ...getDescendants(from)];
  for (const ancestor of ancestorsOfFrom) {
    if (descendantsOfFrom.includes(to)) {
      const pathFromToAncestor: HierarchyNode[] = [from];
      let currentNode = from.parent;
      while (currentNode && currentNode !== ancestor) {
        pathFromToAncestor.unshift(currentNode);
        currentNode = currentNode.parent;
      }
      if (currentNode) pathFromToAncestor.unshift(ancestor);

      const pathFromAncestorToTarget: HierarchyNode[] = [to];
      let currentToNode = to.parent;
      while (currentToNode && currentToNode !== ancestor) {
        pathFromAncestorToTarget.unshift(currentToNode);
        currentToNode = currentToNode.parent;
      }

      if (currentToNode) {
        return [...pathFromToAncestor, ...pathFromAncestorToTarget.slice(1)];
      }
    }
  }

  return null;
}
