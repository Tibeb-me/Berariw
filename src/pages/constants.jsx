// constants.jsx - UPDATED with text input hints and helper text
export const CITIES = [
  'Addis Ababa',
  'Debre birhan',
  'Adama - Bishoftu',
  'Bahir Dar',
  'Dessie - Kombolcha',
  'Dire Dawa - Harar',
  'Gondor',
  'Hawassa',
  'Jijiga',
  'Jimma',
  'Mekele'
];

export const PROPERTY_TYPES = [
  { value: 'car', label: 'car' },
  { value: 'house', label: 'house' },
  { value: 'others', label: 'others' }
];

export const CAR_AD_TYPES = [
  { value: 'sale', label: 'forSale' },
  { value: 'agent-sale', label: 'agentSale' },
  { value: 'for-rent', label: 'forRent' },
  { value: 'wanted', label: 'wanted' }
];

export const HOUSE_AD_TYPES = [
  { value: 'sale', label: 'forSale' },
  { value: 'agent-sale', label: 'agentSale' },
  { value: 'for-rent', label: 'forRent' },
  { value: 'wanted', label: 'wanted' }
];

export const HOUSE_TYPES = [
  { value: 'villa', label: 'villa' },
  { value: 'apartment', label: 'apartment' },
  { value: 'condominium', label: 'condominium' },
  { value: 'warehouse', label: 'warehouse' },
  { value: 'house_ground', label: 'house_ground' },
  { value: 'office', label: 'office' },
  { value: 'shop', label: 'shop' },
  
  { value: 'house_g_plus', label: 'house_g_plus' },
  { value: 'guesthouse', label: 'guesthouse' },
  { value: 'land', label: 'land' }
];

// ==================== OTHERS CATEGORIES ====================

// Electronics
export const ELECTRONICS_SUB_CATEGORIES = [
  { value: 'mobile_phones', label: 'Mobile Phones' },
  { value: 'laptops_computers', label: 'Laptops & Computers' },
  { value: 'tvs_home_theater', label: 'TVs & Home Theater' },
  { value: 'cameras', label: 'Cameras' },
  { value: 'audio_equipment', label: 'Audio Equipment' },
  { value: 'gaming_consoles', label: 'Gaming Consoles' },
  { value: 'other_electronics', label: 'Other Electronics' }
];

// Fashion & Clothing
export const FASHION_SUB_CATEGORIES = [
  { value: 'mens_clothing', label: "Men's Clothing" },
  { value: 'womens_clothing', label: "Women's Clothing" },
  { value: 'kids_clothing', label: "Kids' Clothing" },
  { value: 'shoes', label: 'Shoes' },
  { value: 'watches', label: 'Watches' },
  { value: 'bags_accessories', label: 'Bags & Accessories' },
  { value: 'other_fashion', label: 'Other Fashion' }
];

// Furniture & Home
export const FURNITURE_SUB_CATEGORIES = [
  { value: 'living_room', label: 'Living Room Furniture' },
  { value: 'bedroom', label: 'Bedroom Furniture' },
  { value: 'kitchen_appliances', label: 'Kitchen Appliances' },
  { value: 'refrigerators', label: 'Refrigerators' },
  { value: 'washing_machines', label: 'Washing Machines' },
  { value: 'air_conditioners', label: 'Air Conditioners' },
  { value: 'other_furniture', label: 'Other Furniture' }
];

// Vehicles (Other)
export const OTHER_VEHICLES_SUB_CATEGORIES = [
  { value: 'motorcycles', label: 'Motorcycles' },
  { value: 'bicycles', label: 'Bicycles' },
  { value: 'trucks', label: 'Trucks' },
  { value: 'heavy_equipment', label: 'Heavy Equipment' },
  { value: 'other_vehicles', label: 'Other Vehicles' }
];

// Pets & Animals
export const PETS_SUB_CATEGORIES = [
  { value: 'dogs', label: 'Dogs' },
  { value: 'cats', label: 'Cats' },
  { value: 'birds', label: 'Birds' },
  { value: 'pet_supplies', label: 'Pet Supplies' },
  { value: 'other_pets', label: 'Other Pets' }
];

// Books & Media
export const BOOKS_SUB_CATEGORIES = [
  { value: 'books', label: 'Books' },
  { value: 'dvds_blurays', label: 'DVDs/Blu-rays' },
  { value: 'music', label: 'Music' },
  { value: 'other_media', label: 'Other Media' }
];

// Sports & Hobbies
export const SPORTS_SUB_CATEGORIES = [
  { value: 'sports_equipment', label: 'Sports Equipment' },
  { value: 'gym_equipment', label: 'Gym Equipment' },
  { value: 'musical_instruments', label: 'Musical Instruments' },
  { value: 'other_sports', label: 'Other Sports & Hobbies' }
];

// Baby & Kids
export const BABY_KIDS_SUB_CATEGORIES = [
  { value: 'baby_gear', label: 'Baby Gear' },
  { value: 'toys', label: 'Toys' },
  { value: 'kids_furniture', label: 'Kids Furniture' },
  { value: 'other_baby_kids', label: 'Other Baby & Kids' }
];

// ==================== COMMON OPTIONS FOR OTHERS ====================

// Condition options (for Electronics, Fashion, Furniture, etc.)
export const ITEM_CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like New' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'for_parts', label: 'For Parts/Not Working' }
];

// Alias for ITEM_CONDITIONS to support both naming conventions
export const CONDITION_OPTIONS = ITEM_CONDITIONS;

// Size options (for Fashion)
export const FASHION_SIZES = [
  { value: 'xs', label: 'XS' },
  { value: 's', label: 'S' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
  { value: 'xl', label: 'XL' },
  { value: 'xxl', label: 'XXL' },
  { value: 'custom', label: 'Custom Size' }
];

// Gender/Age options (for Fashion)
export const GENDER_OPTIONS = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'unisex', label: 'Unisex' },
  { value: 'kids', label: 'Kids' }
];

// Material options (for Furniture, Fashion)
export const MATERIAL_OPTIONS = [
  { value: 'wood', label: 'Wood' },
  { value: 'metal', label: 'Metal' },
  { value: 'plastic', label: 'Plastic' },
  { value: 'glass', label: 'Glass' },
  { value: 'fabric', label: 'Fabric' },
  { value: 'leather', label: 'Leather' },
  { value: 'other_material', label: 'Other' }
];

// Brand/Model fields are common across many categories
// Age/Year options
export const AGE_OPTIONS = [
  { value: 'less_than_1', label: 'Less than 1 year' },
  { value: '1_to_2', label: '1-2 years' },
  { value: '2_to_5', label: '2-5 years' },
  { value: '5_to_10', label: '5-10 years' },
  { value: 'more_than_10', label: 'More than 10 years' }
];

// Pet specific options
export const PET_AGES = [
  { value: 'baby', label: 'Baby' },
  { value: 'young', label: 'Young' },
  { value: 'adult', label: 'Adult' },
  { value: 'senior', label: 'Senior' }
];

export const PET_GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' }
];

export const PET_SIZES = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
  { value: 'extra_large', label: 'Extra Large' }
];

// ==================== EXISTING CONSTANTS ====================

export const FUEL_TYPES = [
  { value: 'petrol', label: 'petrol' },
  { value: 'diesel', label: 'diesel' },
  { value: 'electric', label: 'electric' },
  { value: 'hybrid', label: 'hybrid' },
  { value: 'cng', label: 'cng' }
];

export const TRANSMISSION_TYPES = [
  { value: 'manual', label: 'manual' },
  { value: 'automatic', label: 'automatic' },
  { value: 'semi-automatic', label: 'semiAutomatic' }
];

export const FURNISHED_OPTIONS = [
  { value: 'no', label: 'no' },
  { value: 'yes', label: 'yes' },
  { value: 'partially', label: 'partially' }
];

export const PAYMENT_METHODS = [
  { 
    id: 'telebirr', 
    name: 'telebirr', 
    accountNumber: '100034567788', 
    accountName: 'tibeb derso' 
  },
  { 
    id: 'cbe', 
    name: 'cbe', 
    accountNumber: '100034567788', 
    accountName: 'tibeb derso' 
  },
  { 
    id: 'cbebirr', 
    name: 'cbebirr', 
    accountNumber: '100034567788', 
    accountName: 'tibeb derso' 
  }
];

export const NAV_ITEMS = [
  { id: 'browse', label: 'browse', icon: '🔍' },
  { id: 'post', label: 'post', icon: '➕' },
  { id: 'messages', label: 'messages', icon: '💬', showCount: true },
  { id: 'account', label: 'account', icon: '👤' },
  { id: 'support', label: 'support', icon: '🆘', showCount: true }
];

export const CITY_TRANSLATIONS = {
  en: {
    'Addis Ababa': 'Addis Ababa',
    'Debre birhan': 'Debre birhan',
    'Adama - Bishoftu': 'Adama - Bishoftu',
    'Bahir Dar': 'Bahir Dar',
    'Dessie - Kombolcha': 'Dessie - Kombolcha',
    'Dire Dawa - Harar': 'Dire Dawa - Harar',
    'Gondor': 'Gondor',
    'Hawassa': 'Hawassa',
    'Jijiga': 'Jijiga',
    'Jimma': 'Jimma',
    'Mekele': 'Mekele'
  },
  am: {
    'Addis Ababa': 'አዲስ አበባ',
    'Debre birhan': 'ደብረ ብርሀን',
    'Adama - Bishoftu': 'አዳማ - ቢሾፍቱ',
    'Bahir Dar': 'ባሕር ዳር',
    'Dessie - Kombolcha': 'ደሴ - ኮምቦልቻ',
    'Dire Dawa - Harar': 'ድሬዳዋ - ሐረር',
    'Gondor': 'ጎንደር',
    'Hawassa': 'ሐዋሳ',
    'Jijiga': 'ጅጅጋ',
    'Jimma': 'ጅማ',
    'Mekele': 'መቀሌ'
  }
};

export const AD_PRICES = {
  car: {
    sale: 10,
    'agent-sale': 15,
    'for-rent': 9,
    wanted: 5
  },
  house: {
    sale: 10,
    'agent-sale': 15,
    'for-rent': 9,
    wanted: 5
  },
  others: {
    sale: 8,
    'for-rent': 7,
    wanted: 5
  }
};

export const IMAGE_LIMITS = {
  maxTotal: 10,
  minRequired: 3,
  maxSizeMB: 5
};

// ==================== NEW TEXT INPUT HINTS ====================
export const TEXT_INPUT_HINTS = {
  // Price/Budget hints
  price: 'e.g., 5,000 Birr, Negotiable, Contact for price',
  budget: 'e.g., 5,000 Birr, Negotiable, Best offer',
  
  // Car related hints
  year: 'e.g., 2020, 2015-2020, Recent model',
  mileage: 'e.g., 50,000 km, Low mileage, Highway miles',
  
  // House related hints
  bedrooms: 'e.g., 3, Studio, 3+1, 2 Bedrooms',
  bathrooms: 'e.g., 2, 1.5, Shared, 2 full baths',
  area: 'e.g., 120 sqm, Large, 2,500 sqft, Spacious',
  floor_number: 'e.g., 3, Ground floor, Top floor',
  total_floors: 'e.g., 5, 10 story building',
  
  // Others related hints
  title: 'e.g., iPhone 13 Pro, Leather Sofa, Men\'s Jacket',
  
  // Common hints
  make: 'e.g., Toyota, Samsung, Nike',
  model: 'e.g., Corolla, Galaxy S21, Air Max',
  condition: 'e.g., New, Like New, Good, Fair',
  color: 'e.g., Black, Red, Blue, Silver',
  material: 'e.g., Wood, Leather, Cotton, Plastic'
};

// ==================== HELPER TEXT MESSAGES ====================
export const HELPER_TEXT = {
  textAccepted: 'Text accepted - you can enter numbers or description',
  optionalText: 'Optional - you can leave blank or enter any text',
  priceCanBeText: 'You can enter numbers or text (e.g., "Negotiable", "Contact for price")',
  budgetCanBeText: 'You can enter numbers or text (e.g., "Negotiable", "Best offer")',
  yearCanBeText: 'You can enter year or description (e.g., "2020", "Recent model")',
  mileageCanBeText: 'You can enter mileage or description (e.g., "50,000 km", "Low mileage")',
  areaCanBeText: 'You can enter area or description (e.g., "120 sqm", "Spacious")',
  bedroomsCanBeText: 'You can enter number or description (e.g., "3", "Studio", "3+1")',
  bathroomsCanBeText: 'You can enter number or description (e.g., "2", "1.5", "Shared")',
  floorCanBeText: 'You can enter floor number or description (e.g., "3", "Ground floor")',
  optionalField: 'Optional - you can specify or leave blank'
};

// ==================== PLACEHOLDER TEXTS ====================
export const PLACEHOLDERS = {
  // Price placeholders
  enterPrice: 'Enter price (e.g., 5,000 Birr or Negotiable)',
  enterBudget: 'Enter budget (e.g., 5,000 Birr or Negotiable)',
  
  // Car placeholders
  enterMake: 'Enter make (e.g., Toyota, Honda, BMW)',
  enterModel: 'Enter model (e.g., Corolla, Civic, X5)',
  enterYear: 'Enter year (e.g., 2020, 2018, Recent)',
  enterMileage: 'Enter mileage (e.g., 50,000 km, Low)',
  
  // House placeholders
  enterBedrooms: 'Enter bedrooms (e.g., 3, Studio, 3+1)',
  enterBathrooms: 'Enter bathrooms (e.g., 2, 1.5, Shared)',
  enterArea: 'Enter area (e.g., 120 sqm, Large)',
  enterFloor: 'Enter floor (e.g., 3, Ground floor)',
  enterTotalFloors: 'Enter total floors (e.g., 5, 10)',
  
  // Others placeholders
  enterTitle: 'Enter title (e.g., iPhone 13 Pro, Leather Sofa)',
  
  // Address placeholders
  enterAddress: 'Enter your full address',
  enterFullAddress: 'Enter your full address (street, area, landmark)',
  
  // Description placeholders
  describeYourItem: 'Describe your item - condition, features, etc.',
  describeYourNeeds: 'Describe what you are looking for - preferences, requirements, etc.',
  describeYourCar: 'Describe your car - condition, features, history, etc.',
  describeYourProperty: 'Describe your property - features, condition, surroundings, etc.'
};

export const API_ENDPOINTS = {
  BASE_URL: 'https://berariw.negattech.com/',
  POST: 'api/post.php',
  USER_STATS: 'api/get_user_stats.php',
  SUBSCRIPTION: 'api/subscription.php',
  MESSAGES: 'api/messages_api.php',
  NOTIFICATIONS: 'api/notifications_api.php',
  SUPPORT_CHAT: 'api/support_chat_api.php',
  TRANSLATIONS: 'language/'
};

export const ROUTES = {
  DASHBOARD: '/dashboard',
  MESSAGES: '/messages',
  ACCOUNT: '/account',
  SUPPORT: '/support',
  LOGIN: '/login',
  SIGNUP: '/signup'
};

// Helper function to get sub-categories by main category
export const getSubCategoriesByMainCategory = (mainCategory) => {
  switch(mainCategory) {
    case 'electronics':
      return ELECTRONICS_SUB_CATEGORIES;
    case 'fashion':
      return FASHION_SUB_CATEGORIES;
    case 'furniture':
      return FURNITURE_SUB_CATEGORIES;
    case 'vehicles':
      return OTHER_VEHICLES_SUB_CATEGORIES;
    case 'pets':
      return PETS_SUB_CATEGORIES;
    case 'books':
      return BOOKS_SUB_CATEGORIES;
    case 'sports':
      return SPORTS_SUB_CATEGORIES;
    case 'baby':
      return BABY_KIDS_SUB_CATEGORIES;
    default:
      return [];
  }
};

// Complete others categories structure for UI
export const OTHERS_CATEGORIES = [
  {
    id: 'electronics',
    icon: '📱',
    name: 'Electronics',
    subCategories: ELECTRONICS_SUB_CATEGORIES
  },
  {
    id: 'fashion',
    icon: '👕',
    name: 'Fashion & Clothing',
    subCategories: FASHION_SUB_CATEGORIES
  },
  {
    id: 'furniture',
    icon: '🪑',
    name: 'Furniture & Home',
    subCategories: FURNITURE_SUB_CATEGORIES
  },
  {
    id: 'vehicles',
    icon: '🚗',
    name: 'Vehicles (Other)',
    subCategories: OTHER_VEHICLES_SUB_CATEGORIES
  },
  {
    id: 'pets',
    icon: '🐕',
    name: 'Pets & Animals',
    subCategories: PETS_SUB_CATEGORIES
  },
  {
    id: 'books',
    icon: '📚',
    name: 'Books & Media',
    subCategories: BOOKS_SUB_CATEGORIES
  },
  {
    id: 'sports',
    icon: '🏀',
    name: 'Sports & Hobbies',
    subCategories: SPORTS_SUB_CATEGORIES
  },
  {
    id: 'baby',
    icon: '🍼',
    name: 'Baby & Kids',
    subCategories: BABY_KIDS_SUB_CATEGORIES
  }
];