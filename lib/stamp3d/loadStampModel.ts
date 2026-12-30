import { StampUniverse } from "../stampUniverses";
import type { Stamp3DAssetBundle } from "./sharedMaterials";

/**
 * Dynamically lazy-loads ONLY the requested stamp's 3D geometry module when 360° view opens.
 * Never statically bundles extra model modules into initial page load.
 */
export async function loadStamp3DModel(
  universe: StampUniverse
): Promise<Stamp3DAssetBundle> {
  switch (universe.id) {
    case "emerald-flash": {
      const { buildEmeraldFlashModel } = await import("./models/emeraldFlash");
      return buildEmeraldFlashModel();
    }
    case "walnut-craft": {
      const { buildWalnutCraftModel } = await import("./models/walnutCraft");
      return buildWalnutCraftModel();
    }
    case "cobalt-press": {
      const { buildCobaltPressModel } = await import("./models/cobaltPress");
      return buildCobaltPressModel();
    }
    case "crimson-seal": {
      const { buildCrimsonSealModel } = await import("./models/crimsonSeal");
      return buildCrimsonSealModel();
    }
    case "amber-dater": {
      const { buildAmberDaterModel } = await import("./models/amberDater");
      return buildAmberDaterModel();
    }
    case "slate-pocket": {
      const { buildSlatePocketModel } = await import("./models/slatePocket");
      return buildSlatePocketModel();
    }
    case "violet-counter": {
      const { buildVioletCounterModel } = await import("./models/violetCounter");
      return buildVioletCounterModel();
    }
    case "ivory-embosser": {
      const { buildIvoryEmbosserModel } = await import("./models/ivoryEmbosser");
      return buildIvoryEmbosserModel();
    }
    default: {
      const { buildEmeraldFlashModel } = await import("./models/emeraldFlash");
      return buildEmeraldFlashModel();
    }
  }
}
