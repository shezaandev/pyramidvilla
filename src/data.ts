import { Room, Attraction, Testimonial, Amenity } from './types';

export const HERO_IMAGE = "/images/pyramid_night_hero_1779686579681.png";
export const PORTRAIT_ABOUT_IMAGE = "/images/pyramid_day_portrait_1779686601458.png";
export const BEDROOM_2_IMAGE = "/images/pyramid_interior_bedroom_1779686617462.png";
export const GAZEBO_DINING_IMAGE = "/images/pyramid_gazebo_dining_1779686634659.png";
export const BEDROOM_1_IMAGE = "/images/pyramid_wide_interior_1779686659125.png";

// Additional themed elegant stock images for supplementary rooms and categories
export const BEDROOM_3_IMAGE = "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&q=80&w=1200"; // Elegant hotel bedroom
export const BEDROOM_4_IMAGE = "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&q=80&w=1200"; // Penthouse suite look

export const ROOMS: Room[] = [
  {
    id: "bed-01",
    numberName: "BEDROOM 01",
    highlight: "Spacious Master Suite · Attached Bath · Marble Flooring",
    image: BEDROOM_1_IMAGE,
    tags: ["King Bed", "Air Conditioned", "Attached Bath", "Marble Floor"],
    description: "The grand master room features the villa’s signature floor-to-ceiling glass paneling and dark maroon drapes. Wrapped in deep rich walnut wood with a flawless view of the surrounding mountain mist."
  },
  {
    id: "bed-02",
    numberName: "BEDROOM 02",
    highlight: "Bespoke Crimson Accent Suite · Plush Lounge Sofa",
    image: BEDROOM_2_IMAGE,
    tags: ["King Bed", "Air Conditioned", "Attached Bath", "Velvet Sofa"],
    description: "Richly detailed walls featuring cozy crimson velvet seating and meticulously wood-wrapped slanted ceilings. Includes romantic bedside Edison fixtures suspended on raw thick ropes."
  },
  {
    id: "bed-03",
    numberName: "BEDROOM 03",
    highlight: "Poolside View Suite · Ground Floor Direct Access",
    image: BEDROOM_3_IMAGE,
    tags: ["King Bed", "Air Conditioned", "Common Bath Access"],
    description: "Steps away from the shimmering pool courtyard. Wake up, draw the walnut-trimmed sliding panels, and watch the morning sun drift across the water."
  },
  {
    id: "bed-04",
    numberName: "BEDROOM 04",
    highlight: "Upper-Floor Penthouse · Pool-Facing Private Balcony",
    image: BEDROOM_4_IMAGE,
    tags: ["King Bed", "Air Conditioned", "Attached Bath", "Balcony View"],
    description: "The crown jewel. Situated at the very apex of the dramatic A-frame, featuring a elevated vantage point over Lonavala. Step out onto your private wood-clad balcony viewing the pool below under the night sky.",
    isSpecial: true
  }
];

export const ATTRACTIONS: Attraction[] = [
  {
    name: "Bhaje Caves",
    distance: "5 KM",
    description: "Ancient Buddhist rock-cut caves, circa 200 BCE, containing historic stupas and carvings."
  },
  {
    name: "Karla Caves",
    distance: "7 KM",
    description: "One of the oldest and largest Hinayana Buddhist cave temples in India, featuring grand pillars."
  },
  {
    name: "Lohagad Fort",
    distance: "8 KM",
    description: "A hilltop Maratha fortress offering breathtaking panoramic views of the Sahyadri mountains."
  },
  {
    name: "Wet n Joy Waterpark",
    distance: "8 KM",
    description: "Lonavala's premier high-thrill waterpark, ideal for family celebrations and group events."
  },
  {
    name: "Paragliding Mantra",
    distance: "15 KM",
    description: "Experience tandem paragliding over the dramatic mist-shrouded Sahyadri valley."
  }
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: "rev-1",
    stars: 5,
    quote: "Staying inside this actual pyramid was breathtaking! The A-frame architecture is incredibly photogenic. The pool is crystal clear and lights up dramatically at night. We celebrated my husband's 30th birthday here, and the caretaker arranged the perfect BBQ setup. Fully private and luxurious!",
    guestName: "PRIYA S.",
    occasion: "BIRTHDAY CELEBRATION"
  },
  {
    id: "rev-2",
    stars: 5,
    quote: "The wood-paneled interiors are so cozy, warm, and rich. It felt like being transported to a private boutique chalet in Europe, but right here in Lonavala. Having the entire place to our group, with such massive glass walls and white marble floors, was worth every single rupee.",
    guestName: "ROHAN M.",
    occasion: "FAMILY REUNIONS"
  },
  {
    id: "rev-3",
    stars: 5,
    quote: "AuraStays raises the bar! Our pets loved the sprawling outdoor garden and deck. The caretaker cooked fresh, delicious Maharashtrian meals in the poolside gazebo. Waking up to the mountain views through those massive triangular windows was unforgettable.",
    guestName: "ANKITA D.",
    occasion: "FRIENDS WEEKEND GATEWAY"
  }
];

export const AMENITIES: Amenity[] = [
  // Included
  { name: "Private Swimming Pool (25×14 ft)", category: "included" },
  { name: "All 4 Bedrooms Air Conditioned", category: "included" },
  { name: "Smart TV in Living Room", category: "included" },
  { name: "Free High-Speed WiFi", category: "included" },
  { name: "Mini Refrigerator", category: "included" },
  { name: "Purified RO Water", category: "included" },
  { name: "Bluetooth Music System", category: "included" },
  { name: "3-Hour Inverter Backup", category: "included" },
  { name: "Extra Mattresses Available", category: "included" },
  { name: "Covered Parking", category: "included" },
  { name: "CCTV Security", category: "included" },
  { name: "Play Area", category: "included" },
  
  // Available on request
  { name: "BBQ / Barbeque Setup (chargeable)", category: "request" },
  { name: "All Meals Arranged On Demand", category: "request" },
  { name: "SPA & Wellness (chargeable)", category: "request" },
  { name: "Birthday / Anniversary / Surprise Party Decoration", category: "request" },
  { name: "Additional Guests (charges apply)", category: "request" }
];

export const GAME_AMENITIES = ["CRICKET", "VOLLEYBALL", "BADMINTON", "CARROM", "BASKETBALL"];

export const GALLERY_IMAGES = [
  {
    id: "gal-1",
    url: "/images/pyramid_night_hero_1779686579681.png",
    caption: "Nighttime Exterior Glow",
    category: "Exterior",
    span: "col-span-2 md:col-span-2 row-span-1"
  },
  {
    id: "gal-2",
    url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&q=80&w=1200", // Elegant wood lounge
    caption: "The Living Room",
    category: "Interior",
    span: "col-span-2 md:col-span-1 row-span-1"
  },
  {
    id: "gal-3",
    url: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&q=80&w=1200", // Shimmering luxury pool
    caption: "Pool at Night",
    category: "Pool",
    span: "col-span-2 md:col-span-1 row-span-1"
  },
  {
    id: "gal-4",
    url: "/images/pyramid_wide_interior_1779686659125.png",
    caption: "Master Suite Detail",
    category: "Interior",
    span: "col-span-2 md:col-span-1 row-span-1"
  },
  {
    id: "gal-5",
    url: "/images/pyramid_gazebo_dining_1779686634659.png",
    caption: "Gazebo Dining Courtyard",
    category: "Dining",
    span: "col-span-2 md:col-span-1 row-span-1"
  },
  {
    id: "gal-6",
    url: "/images/pyramid_day_portrait_1779686601458.png",
    caption: "Daytime Exterior in Palms",
    category: "Exterior",
    span: "col-span-2 md:col-span-1 row-span-1"
  },
  {
    id: "gal-7",
    url: "/images/pyramid_interior_bedroom_1779686617462.png",
    caption: "Crimson Accent Room",
    category: "Interior",
    span: "col-span-2 md:col-span-1 row-span-1"
  }
];

export const FOOD_SCHEDULE = [
  {
    meal: "BREAKFAST",
    time: "9:00 – 10:00 AM",
    desc: "One hot tea or coffee served with your primary choice of Aloo Paratha with curd, Bhurji Pav, spiced Poha, or fluffy egg Omelets."
  },
  {
    meal: "LUNCH",
    time: "2:00 – 3:00 PM",
    desc: "Fragrant rice, freshly cooked chapati/bhakari, with 2 local vegetable curries (Bhendi, Paneer Masala, Palak, or Chole), or rich home-style Chicken Gravy and dry Sukka."
  },
  {
    meal: "DINNER",
    time: "8:30 – 9:30 PM",
    desc: "A repeat of the comforting lunch menu crafted fresh, or an elaborate celebratory slow-cooked Chicken Biryani with raita."
  },
  {
    meal: "EVENING SNACK",
    time: "5:30 – 6:30 PM",
    desc: "Warm brewed cutting Masala tea or Nescafe coffee served with sweet crisp biscuits next to the pool landscape."
  }
];
