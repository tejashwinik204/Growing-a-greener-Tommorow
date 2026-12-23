import { PlantCategory } from '../types';

export interface CategoryPreset {
  name: string;
  botanical: string;
  photo: string;
}

export interface PlantCategoryMeta {
  id: PlantCategory;
  label: string;
  pluralLabel: string;
  tagPrefix: string;
  description: string;
  textClass: string;
  surfaceClass: string;
  dotClass: string;
  selectedBorderClass: string;
  defaultPhoto: string;
  presets: CategoryPreset[];
}

const DEFAULT_GREEN_PHOTO = '/src/assets/images/neem_tree_sapling_1794401244859.jpg';
const DEFAULT_GROVE_PHOTO = '/src/assets/images/banyan_tree_sapling_1794401247035.jpg';

export const PLANT_CATEGORY_ORDER: PlantCategory[] = ['flower', 'fruit', 'vegetable', 'tree'];

export const PLANT_CATEGORIES: Record<PlantCategory, PlantCategoryMeta> = {
  flower: {
    id: 'flower',
    label: 'Flower',
    pluralLabel: 'Flowers',
    tagPrefix: 'PT-FLW',
    description: 'Flowers like rose, jasmine, hibiscus & marigold',
    textClass: 'text-rose-700 dark:text-rose-400',
    surfaceClass: 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/30 dark:border-rose-900/50',
    dotClass: 'bg-rose-500',
    selectedBorderClass: 'border-rose-600 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100',
    defaultPhoto: DEFAULT_GREEN_PHOTO,
    presets: [
      { name: 'Rose', botanical: 'Rosa', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Jasmine', botanical: 'Jasminum sambac', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Marigold', botanical: 'Tagetes erecta', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Hibiscus', botanical: 'Hibiscus rosa-sinensis', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Sunflower', botanical: 'Helianthus annuus', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Sacred Lotus', botanical: 'Nelumbo nucifera', photo: DEFAULT_GROVE_PHOTO }
    ]
  },
  fruit: {
    id: 'fruit',
    label: 'Fruit',
    pluralLabel: 'Fruits',
    tagPrefix: 'PT-FRT',
    description: 'Fruits like mango, guava, papaya & lemon',
    textClass: 'text-orange-700 dark:text-orange-400',
    surfaceClass: 'bg-orange-50/70 border-orange-200 dark:bg-orange-950/30 dark:border-orange-900/50',
    dotClass: 'bg-orange-500',
    selectedBorderClass: 'border-orange-600 bg-orange-50 text-orange-950 dark:border-orange-500 dark:bg-orange-950/50 dark:text-orange-100',
    defaultPhoto: DEFAULT_GROVE_PHOTO,
    presets: [
      { name: 'Mango', botanical: 'Mangifera indica', photo: DEFAULT_GROVE_PHOTO },
      { name: 'Guava', botanical: 'Psidium guajava', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Papaya', botanical: 'Carica papaya', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Pomegranate', botanical: 'Punica granatum', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Lemon', botanical: 'Citrus limon', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Banana', botanical: 'Musa', photo: DEFAULT_GROVE_PHOTO }
    ]
  },
  vegetable: {
    id: 'vegetable',
    label: 'Vegetable',
    pluralLabel: 'Vegetables',
    tagPrefix: 'PT-VEG',
    description: 'Home vegetables like tomato, chilli, spinach & okra',
    textClass: 'text-lime-700 dark:text-lime-400',
    surfaceClass: 'bg-lime-50/70 border-lime-200 dark:bg-lime-950/30 dark:border-lime-900/50',
    dotClass: 'bg-lime-600',
    selectedBorderClass: 'border-lime-600 bg-lime-50 text-lime-950 dark:border-lime-500 dark:bg-lime-950/50 dark:text-lime-100',
    defaultPhoto: DEFAULT_GREEN_PHOTO,
    presets: [
      { name: 'Tomato', botanical: 'Solanum lycopersicum', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Brinjal (Eggplant)', botanical: 'Solanum melongena', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Green Chilli', botanical: 'Capsicum annuum', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Spinach', botanical: 'Spinacia oleracea', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Okra (Bhindi)', botanical: 'Abelmoschus esculentus', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Curry Leaf', botanical: 'Murraya koenigii', photo: DEFAULT_GREEN_PHOTO }
    ]
  },
  tree: {
    id: 'tree',
    label: 'Tree / Other',
    pluralLabel: 'Trees / Other',
    tagPrefix: 'PT-TRE',
    description: 'Trees, herbs & other plants like neem, banyan & tulsi',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    surfaceClass: 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50',
    dotClass: 'bg-emerald-600',
    selectedBorderClass: 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-100',
    defaultPhoto: DEFAULT_GROVE_PHOTO,
    presets: [
      { name: 'Neem (Margosa)', botanical: 'Azadirachta indica', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Banyan', botanical: 'Ficus benghalensis', photo: DEFAULT_GROVE_PHOTO },
      { name: 'Peepal (Bodhi)', botanical: 'Ficus religiosa', photo: DEFAULT_GROVE_PHOTO },
      { name: 'Tulsi (Holy Basil)', botanical: 'Ocimum tenuiflorum', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Sandalwood', botanical: 'Santalum album', photo: DEFAULT_GREEN_PHOTO },
      { name: 'Aloe Vera', botanical: 'Aloe barbadensis', photo: DEFAULT_GREEN_PHOTO }
    ]
  }
};

export const getPlantCategoryMeta = (category?: PlantCategory): PlantCategoryMeta =>
  PLANT_CATEGORIES[category || 'tree'] || PLANT_CATEGORIES.tree;
