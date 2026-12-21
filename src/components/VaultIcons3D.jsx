import React from 'react';
import { Icon3D, getItemIconName } from './Icons3D';

export function resolveIconKind(input = {}) {
  return getItemIconName(input);
}

export function Vault3DIcon({ kind = 'document', size = 44, className = '' }) {
  return <Icon3D name={kind || 'document'} size={size} className={className} />;
}
