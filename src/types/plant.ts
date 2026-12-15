
import type { SectionSources } from "../lib/sources";
import type { SectionKey, SectionPhoto } from "./records";

export interface Plant {
  id: string;
  name?: string;
  commonName: string;  // Display name: the first of the common names in species.commonName
  aliases?: string[];  // The other common names ("Also called ...")
  code?: string;  // Specimen code, e.g. NDDU-0001
  created?: string;
  updated?: string;
  scientificName: string;  // Binomial name from species.scientificName
  commonNames?: string;  // Every common name exactly as stored, separated by " / "
  image?: string;  // Image from species collection
  thumbnail?: string;  // Smaller copy for lists and cards
  medium?: string;  // Copy 1200 px wide, for the plant page
  
  // Species Metadata
  genus?: string;  // Reference to genus name or ID
  genusId?: string;  // Genus record ID (if available separately)
  author?: string;  // Author who named the species
  botanicalAbbreviation?: string;  // Shown beside the scientific name
  year?: number;  // Year of scientific description
  conservationStatus?: string;  // Conservation status
  growthHabit?: string;  // one or more of Tree, Shrub, Herbaceous, Grass, Vine, comma separated
  origin?: string;  // Native, Endemic, Introduced, or a kind of introduced (see lib/origin)
  iucnCategory?: string;  // Global status: IUCN code, e.g. "LC". Empty = not recorded
  denrClassification?: string;  // National status: DENR code, e.g. "OWS". Empty = not recorded
  iucnYear?: number;  // Year of the IUCN assessment. Unset = not recorded
  iucnUrl?: string;  // Link to the IUCN assessment
  denrDao?: string;  // DENR Administrative Order the classification comes from, e.g. "DAO 2017-11"
  denrListing?: string;  // Page, annex, section or entry in that order
  notes?: string;  // Additional notes
  field?: string;  // Alternative image field
  
  // Taxonomy (from relationships)
  domain?: string;
  kingdom?: string;
  phylum?: string;
  klass?: string;  // Class (renamed to avoid keyword)
  order?: string;
  family?: string;
  species?: string;
  
  // Details (Legacy - may not be present in species)
  morphology?: string;
  ecology?: string;
  distribution?: string;
  uses?: string;
  sectionPhotos?: Partial<Record<SectionKey, SectionPhoto[]>>;
  sources?: SectionSources;  // Where each section's information comes from
  
  // Legacy
  description?: string;
  taxonomy?: {
    kingdom: string;
    order: string;
    family: string;
    genus: string;
    species: string;
  };
}
