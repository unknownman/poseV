/**
 * Schema Versioning and Migration
 *
 * Handles versioning for Movement JSON, Rig definitions, and data formats
 * Enables backward compatibility and graceful degradation
 */

/**
 * Current SDK version (semantic versioning)
 */
export const SDK_VERSION = '1.0.0';

/**
 * Schema versions for different data formats
 */
export enum SchemaVersion {
  MOVEMENT_V1 = 'movement-1.0.0',
  RIG_V1 = 'rig-1.0.0',
  KEYFRAME_V1 = 'keyframe-1.0.0',
}

/**
 * Schema version manifest
 */
export const SCHEMA_VERSIONS = {
  movement: {
    current: '1.0.0',
    supported: ['1.0.0'],
    breaking: ['1.0.0'],
  },
  rig: {
    current: '1.0.0',
    supported: ['1.0.0'],
    breaking: ['1.0.0'],
  },
  keyframe: {
    current: '1.0.0',
    supported: ['1.0.0'],
    breaking: ['1.0.0'],
  },
} as const;

/**
 * Check if schema version is supported
 */
export function isSchemaSupportedSchema(
  dataType: 'movement' | 'rig' | 'keyframe',
  version: string
): boolean {
  const manifest = SCHEMA_VERSIONS[dataType];
  return (manifest.supported as readonly string[]).includes(version);
}

/**
 * Check if schema version is breaking (incompatible)
 */
export function isBreakingSchemaVersion(
  dataType: 'movement' | 'rig' | 'keyframe',
  version: string
): boolean {
  const manifest = SCHEMA_VERSIONS[dataType];
  return (manifest.breaking as readonly string[]).includes(version);
}

/**
 * Migrate data from old schema to new schema
 */
export function migrateSchema(
  _dataType: 'movement' | 'rig' | 'keyframe',
  data: Record<string, unknown>,
  fromVersion: string,
  toVersion: string
): Record<string, unknown> {
  // Currently no migrations needed (v1.0.0 only)
  // In future versions, implement migration logic here
  if (fromVersion === toVersion) {
    return data;
  }

  // For now, return data as-is with warning
  console.warn(
    `[Schema] Migration from ${fromVersion} to ${toVersion} not yet implemented`
  );
  return data;
}

/**
 * Get version compatibility matrix
 */
export function getVersionCompatibility(
  clientVersion: string
): {
  compatible: boolean;
  warnings: string[];
  suggestions: string[];
} {
  const warnings: string[] = [];
  const suggestions: string[] = [];

  // Parse version
  const [clientMajor, clientMinor] = clientVersion.split('.').map(Number);
  const [sdkMajor, sdkMinor] = SDK_VERSION.split('.').map(Number);

  if (clientMajor !== sdkMajor) {
    return {
      compatible: false,
      warnings: [`Major version mismatch: client ${clientVersion} vs SDK ${SDK_VERSION}`],
      suggestions: [
        'Update client code to match SDK major version',
        'Check breaking changes in changelog',
      ],
    };
  }

  if (clientMinor > sdkMinor) {
    warnings.push(`Client version ${clientVersion} newer than SDK ${SDK_VERSION}`);
    suggestions.push('Update SDK to latest version');
  }

  return {
    compatible: true,
    warnings,
    suggestions,
  };
}
