import { ColorCategory } from "../types/qortal";

export const determineGroup = (tier: number): ColorCategory => {
  switch (tier) {
    case 5: return "whale";    // Tier 5 (Level 9-10)
    case 4: return "large";    // Tier 4 (Level 7-8)
    case 3: return "medium";   // Tier 3 (Level 5-6)
    case 2: return "small";    // Tier 2 (Level 3-4)
    case 1: return "tiny";     // Tier 1 (Level 1-2)
    case 0: return "minimal";  // Tier 0 (Level 0)
    default: return "micro";   // Fallback
  }
};

export const LIGHT_COLORS: Record<ColorCategory, string> = {
  whale: "#8e44ad",    // Purple - Tier 5
  large: "#27ae60",    // Green - Tier 4
  medium: "#2980b9",   // Blue - Tier 3
  small: "#f39c12",    // Yellow - Tier 2
  tiny: "#c0392b",     // Red - Tier 1
  minimal: "#8e44ad",  // Purple - Tier 0 
  micro: "#4f46e5",    // Indigo - fallback
};

export const DARK_COLORS: Record<ColorCategory, string> = {
  whale: "#9b59b6",    // Purple - Tier 5
  large: "#2ecc71",    // Green - Tier 4
  medium: "#3498db",   // Blue - Tier 3
  small: "#f1c40f",    // Yellow - Tier 2
  tiny: "#e74c3c",     // Red - Tier 1
  minimal: "#9b59b6",  // Purple - Tier 0 
  micro: "#818cf8",    // Indigo - fallback
};