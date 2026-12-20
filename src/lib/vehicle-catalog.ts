export type VehicleBodyType =
  | "suv"
  | "big_suv"
  | "mpv"
  | "hatch"
  | "sedan"
  | "pickup"
  | "motor_matic"
  | "motor_maxi"
  | "motor_sport";

export interface VehicleCatalogEntry {
  slug: string;
  merek: string;
  model: string;
  jenis: "MOBIL" | "MOTOR";
  bodyType: VehicleBodyType;
  defaultColor: string;
  defaultColorName: string;
  aliases: string[];
}

export const BODY_TYPE_LABELS: Record<VehicleBodyType, string> = {
  suv: "SUV / Crossover",
  big_suv: "Big SUV / Ladder Frame",
  mpv: "MPV / Mobil Keluarga",
  hatch: "Hatchback / City Car",
  sedan: "Sedan",
  pickup: "Pickup / Niaga",
  motor_matic: "Motor",
  motor_maxi: "Motor",
  motor_sport: "Motor",
};

export const INDONESIAN_VEHICLE_CATALOG: VehicleCatalogEntry[] = [
  // MPV / Keluarga (12)
  { slug: "toyota-avanza", merek: "Toyota", model: "Avanza", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#ECEFF2", defaultColorName: "Putih Mutiara", aliases: ["avanza"] },
  { slug: "toyota-veloz", merek: "Toyota", model: "Avanza Veloz", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#ECEFF2", defaultColorName: "Putih Mutiara", aliases: ["veloz"] },
  { slug: "toyota-innova-reborn", merek: "Toyota", model: "Kijang Innova Reborn", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#9AA5B2", defaultColorName: "Silver Metalik", aliases: ["innova reborn", "kijang innova", "innova"] },
  { slug: "toyota-innova-zenix", merek: "Toyota", model: "Innova Zenix", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#232931", defaultColorName: "Hitam Metalik", aliases: ["zenix"] },
  { slug: "toyota-calya", merek: "Toyota", model: "Calya", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#B0BAC5", defaultColorName: "Silver", aliases: ["calya"] },
  { slug: "daihatsu-xenia", merek: "Daihatsu", model: "Xenia", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["xenia"] },
  { slug: "daihatsu-sigra", merek: "Daihatsu", model: "Sigra", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#6F7A87", defaultColorName: "Abu-abu Metalik", aliases: ["sigra"] },
  { slug: "mitsubishi-xpander", merek: "Mitsubishi", model: "Xpander", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#ECEFF2", defaultColorName: "Putih Mutiara", aliases: ["xpander"] },
  { slug: "suzuki-ertiga", merek: "Suzuki", model: "Ertiga", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#9AA5B2", defaultColorName: "Silver", aliases: ["ertiga"] },
  { slug: "honda-mobilio", merek: "Honda", model: "Mobilio", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["mobilio"] },
  { slug: "hyundai-stargazer", merek: "Hyundai", model: "Stargazer", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#A9B3BE", defaultColorName: "Silver", aliases: ["stargazer"] },
  { slug: "wuling-confero", merek: "Wuling", model: "Confero", jenis: "MOBIL", bodyType: "mpv", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["confero", "cortez"] },

  // SUV / Crossover (10)
  { slug: "honda-hr-v", merek: "Honda", model: "HR-V", jenis: "MOBIL", bodyType: "suv", defaultColor: "#6F7A87", defaultColorName: "Abu-abu Metalik", aliases: ["hr-v", "hrv"] },
  { slug: "honda-br-v", merek: "Honda", model: "BR-V", jenis: "MOBIL", bodyType: "suv", defaultColor: "#ECEFF2", defaultColorName: "Putih Mutiara", aliases: ["br-v", "brv"] },
  { slug: "honda-cr-v", merek: "Honda", model: "CR-V", jenis: "MOBIL", bodyType: "suv", defaultColor: "#232931", defaultColorName: "Hitam Metalik", aliases: ["cr-v", "crv"] },
  { slug: "honda-wr-v", merek: "Honda", model: "WR-V", jenis: "MOBIL", bodyType: "suv", defaultColor: "#C63638", defaultColorName: "Merah Ignite", aliases: ["wr-v", "wrv"] },
  { slug: "toyota-rush", merek: "Toyota", model: "Rush", jenis: "MOBIL", bodyType: "suv", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["rush"] },
  { slug: "daihatsu-terios", merek: "Daihatsu", model: "Terios", jenis: "MOBIL", bodyType: "suv", defaultColor: "#232931", defaultColorName: "Hitam", aliases: ["terios"] },
  { slug: "toyota-raize", merek: "Toyota", model: "Raize", jenis: "MOBIL", bodyType: "suv", defaultColor: "#D4A32E", defaultColorName: "Kuning", aliases: ["raize"] },
  { slug: "daihatsu-rocky", merek: "Daihatsu", model: "Rocky", jenis: "MOBIL", bodyType: "suv", defaultColor: "#C63638", defaultColorName: "Merah", aliases: ["rocky"] },
  { slug: "suzuki-xl7", merek: "Suzuki", model: "XL7", jenis: "MOBIL", bodyType: "suv", defaultColor: "#D96A26", defaultColorName: "Oranye", aliases: ["xl7", "xl-7"] },
  { slug: "hyundai-creta", merek: "Hyundai", model: "Creta", jenis: "MOBIL", bodyType: "suv", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["creta", "almaz", "yaris cross", "corolla cross", "tiggo", "cx-5", "cx-3"] },

  // Big SUV / Ladder Frame (3)
  { slug: "toyota-fortuner", merek: "Toyota", model: "Fortuner", jenis: "MOBIL", bodyType: "big_suv", defaultColor: "#1D232B", defaultColorName: "Hitam Metalik", aliases: ["fortuner"] },
  { slug: "mitsubishi-pajero-sport", merek: "Mitsubishi", model: "Pajero Sport", jenis: "MOBIL", bodyType: "big_suv", defaultColor: "#ECEFF2", defaultColorName: "Putih Mutiara", aliases: ["pajero"] },
  { slug: "hyundai-palisade", merek: "Hyundai", model: "Palisade", jenis: "MOBIL", bodyType: "big_suv", defaultColor: "#1E3A5F", defaultColorName: "Biru Gelap", aliases: ["palisade", "santa fe", "mu-x", "terra", "land cruiser"] },

  // Hatchback / City Car (6)
  { slug: "honda-brio", merek: "Honda", model: "Brio RS", jenis: "MOBIL", bodyType: "hatch", defaultColor: "#D4A32E", defaultColorName: "Kuning", aliases: ["brio"] },
  { slug: "toyota-agya", merek: "Toyota", model: "Agya", jenis: "MOBIL", bodyType: "hatch", defaultColor: "#C63638", defaultColorName: "Merah", aliases: ["agya"] },
  { slug: "daihatsu-ayla", merek: "Daihatsu", model: "Ayla", jenis: "MOBIL", bodyType: "hatch", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["ayla"] },
  { slug: "honda-jazz", merek: "Honda", model: "Jazz", jenis: "MOBIL", bodyType: "hatch", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["jazz", "city hatchback"] },
  { slug: "toyota-yaris", merek: "Toyota", model: "Yaris", jenis: "MOBIL", bodyType: "hatch", defaultColor: "#C63638", defaultColorName: "Merah", aliases: ["yaris"] },
  { slug: "suzuki-baleno", merek: "Suzuki", model: "Baleno", jenis: "MOBIL", bodyType: "hatch", defaultColor: "#2D5F9E", defaultColorName: "Biru", aliases: ["baleno", "ignis", "swift", "sirion", "binguo", "air ev", "mirage"] },

  // Sedan (3)
  { slug: "honda-civic", merek: "Honda", model: "Civic RS", jenis: "MOBIL", bodyType: "sedan", defaultColor: "#C63638", defaultColorName: "Merah Ignite", aliases: ["civic"] },
  { slug: "toyota-vios", merek: "Toyota", model: "Vios", jenis: "MOBIL", bodyType: "sedan", defaultColor: "#9AA5B2", defaultColorName: "Silver", aliases: ["vios", "altis", "corolla"] },
  { slug: "toyota-camry", merek: "Toyota", model: "Camry", jenis: "MOBIL", bodyType: "sedan", defaultColor: "#1D232B", defaultColorName: "Hitam Metalik", aliases: ["camry", "accord", "city", "mazda 3", "bmw", "mercedes"] },

  // Pickup / Niaga (3)
  { slug: "daihatsu-gran-max", merek: "Daihatsu", model: "Gran Max Pick Up", jenis: "MOBIL", bodyType: "pickup", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["gran max", "granmax", "luxio"] },
  { slug: "suzuki-carry", merek: "Suzuki", model: "New Carry Pick Up", jenis: "MOBIL", bodyType: "pickup", defaultColor: "#1D232B", defaultColorName: "Hitam", aliases: ["carry", "l300"] },
  { slug: "toyota-hilux", merek: "Toyota", model: "Hilux", jenis: "MOBIL", bodyType: "pickup", defaultColor: "#9AA5B2", defaultColorName: "Silver", aliases: ["hilux", "triton", "navara", "ranger", "d-max"] },

  // Motor Matic Harian (9)
  { slug: "honda-beat", merek: "Honda", model: "BeAT", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#232931", defaultColorName: "Hitam Doff", aliases: ["beat"] },
  { slug: "honda-vario-125", merek: "Honda", model: "Vario 125", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#2D5F9E", defaultColorName: "Biru Matte", aliases: ["vario 125"] },
  { slug: "honda-vario-160", merek: "Honda", model: "Vario 160 ABS", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#232931", defaultColorName: "Hitam Doff", aliases: ["vario 160", "vario"] },
  { slug: "honda-scoopy", merek: "Honda", model: "Scoopy", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#C63638", defaultColorName: "Merah", aliases: ["scoopy", "genio", "stylo"] },
  { slug: "yamaha-mio-m3", merek: "Yamaha", model: "Mio M3 125", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#D4A32E", defaultColorName: "Kuning", aliases: ["mio", "gear 125", "freego"] },
  { slug: "yamaha-fazzio", merek: "Yamaha", model: "Fazzio Hybrid", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#2A7B76", defaultColorName: "Sage Teal", aliases: ["fazzio", "filano", "grand filano"] },
  { slug: "vespa-sprint", merek: "Vespa", model: "Sprint 150", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#ECEFF2", defaultColorName: "Putih", aliases: ["vespa", "sprint", "primavera", "lx"] },
  { slug: "suzuki-nex-ii", merek: "Suzuki", model: "Nex II", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#2D5F9E", defaultColorName: "Biru", aliases: ["nex", "address", "avenis"] },
  { slug: "honda-supra-x", merek: "Honda", model: "Supra X 125", jenis: "MOTOR", bodyType: "motor_matic", defaultColor: "#1D232B", defaultColorName: "Hitam", aliases: ["supra", "revo", "jupiter", "vega", "mx king"] },

  // Maxi Scooter (5)
  { slug: "yamaha-nmax-155", merek: "Yamaha", model: "NMAX 155", jenis: "MOTOR", bodyType: "motor_maxi", defaultColor: "#2D5F9E", defaultColorName: "Biru Matte", aliases: ["nmax"] },
  { slug: "yamaha-aerox-155", merek: "Yamaha", model: "Aerox 155", jenis: "MOTOR", bodyType: "motor_maxi", defaultColor: "#1D232B", defaultColorName: "Hitam", aliases: ["aerox", "lexi"] },
  { slug: "honda-pcx-160", merek: "Honda", model: "PCX 160", jenis: "MOTOR", bodyType: "motor_maxi", defaultColor: "#ECEFF2", defaultColorName: "Putih Mutiara", aliases: ["pcx"] },
  { slug: "honda-adv-160", merek: "Honda", model: "ADV 160", jenis: "MOTOR", bodyType: "motor_maxi", defaultColor: "#6F7A87", defaultColorName: "Abu-abu", aliases: ["adv"] },
  { slug: "yamaha-xmax-250", merek: "Yamaha", model: "XMAX 250", jenis: "MOTOR", bodyType: "motor_maxi", defaultColor: "#232931", defaultColorName: "Hitam Doff", aliases: ["xmax", "forza", "burgman"] },

  // Motor Sport / Trail (5)
  { slug: "honda-cbr150r", merek: "Honda", model: "CBR150R", jenis: "MOTOR", bodyType: "motor_sport", defaultColor: "#C63638", defaultColorName: "Merah", aliases: ["cbr", "cb150r", "sonic"] },
  { slug: "yamaha-r15", merek: "Yamaha", model: "YZF-R15", jenis: "MOTOR", bodyType: "motor_sport", defaultColor: "#2D5F9E", defaultColorName: "Biru Racing", aliases: ["r15", "r25", "mt-15", "mt15", "vixion", "xsr"] },
  { slug: "kawasaki-ninja-250", merek: "Kawasaki", model: "Ninja 250", jenis: "MOTOR", bodyType: "motor_sport", defaultColor: "#2A7B76", defaultColorName: "Hijau", aliases: ["ninja", "zx25r", "zx-25r", "w175"] },
  { slug: "kawasaki-klx-150", merek: "Kawasaki", model: "KLX 150", jenis: "MOTOR", bodyType: "motor_sport", defaultColor: "#2A7B76", defaultColorName: "Hijau", aliases: ["klx", "d-tracker"] },
  { slug: "honda-crf150l", merek: "Honda", model: "CRF150L", jenis: "MOTOR", bodyType: "motor_sport", defaultColor: "#C63638", defaultColorName: "Merah", aliases: ["crf", "wr155", "satria", "gsx"] },
];

export interface MatchedVehicleModel {
  slug: string;
  bodyType: VehicleBodyType;
  bodyLabel: string;
  catalogMatch: VehicleCatalogEntry | null;
}

export function matchVehicleCatalog(
  jenisKendaraan: string,
  merek: string,
  modelTipe: string
): MatchedVehicleModel {
  const isMotor = jenisKendaraan.toUpperCase() === "MOTOR";
  const hay = `${merek} ${modelTipe}`.toLowerCase();

  let best: VehicleCatalogEntry | null = null;
  let bestAliasLen = 0;

  for (const entry of INDONESIAN_VEHICLE_CATALOG) {
    if (isMotor && entry.jenis !== "MOTOR") continue;
    if (!isMotor && entry.jenis !== "MOBIL") continue;
    for (const alias of entry.aliases) {
      if (hay.includes(alias) && alias.length > bestAliasLen) {
        best = entry;
        bestAliasLen = alias.length;
      }
    }
  }

  const bodyType: VehicleBodyType = best
    ? best.bodyType
    : isMotor
      ? "motor_matic"
      : "mpv";

  const slug =
    best?.slug ||
    `${merek}-${modelTipe}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  return {
    slug,
    bodyType,
    bodyLabel: BODY_TYPE_LABELS[bodyType],
    catalogMatch: best,
  };
}

export function resolvePaintHex(warna?: string | null): string {
  const w = (warna || "").toLowerCase();
  if (!w) return "#ECEFF2";
  if (w.includes("putih") || w.includes("white") || w.includes("pearl")) return "#EEF2F5";
  if (w.includes("hitam") || w.includes("black") || w.includes("charcoal")) return "#232931";
  if (w.includes("abu") || w.includes("grey") || w.includes("gray") || w.includes("gunmetal") || w.includes("titanium")) return "#6F7A87";
  if (w.includes("silver") || w.includes("perak")) return "#A9B3BE";
  if (w.includes("merah") || w.includes("red") || w.includes("maroon")) return "#C63638";
  if (w.includes("biru") || w.includes("blue") || w.includes("navy")) return "#285B9A";
  if (w.includes("hijau") || w.includes("green") || w.includes("teal") || w.includes("sage")) return "#247A72";
  if (w.includes("kuning") || w.includes("yellow") || w.includes("emas") || w.includes("gold")) return "#D4A32E";
  if (w.includes("oranye") || w.includes("orange")) return "#D96A26";
  if (w.includes("cokelat") || w.includes("coklat") || w.includes("brown") || w.includes("bronze")) return "#76513E";
  return "#DCE4E8";
}
