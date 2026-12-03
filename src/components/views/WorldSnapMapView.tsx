import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  BookOpen,
  Building2,
  Compass,
  ExternalLink,
  EyeOff,
  Globe,
  GraduationCap,
  Hand,
  HeartHandshake,
  Hospital,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Minus,
  Navigation,
  Plane,
  Plus,
  Radar,
  Route,
  Search,
  ShoppingBag,
  Star,
  TreePine,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { SnapVisibilityMode } from '../../types/campus';
import { SmartImage } from '../ui/SmartImage';

// Anchor coordinate: Rathinam Techzone Campus, Eachanari, Pollachi Main Road (NH 83), Coimbatore
const RATHINAM_ORIGIN = {
  name: 'Rathinam College (Techzone Campus)',
  area: 'Eachanari • Pollachi Main Rd (NH 83)',
  lat: 10.9346,
  lng: 76.9786,
};

const SVG_WIDTH = 1200;
const SVG_HEIGHT = 840;
const CENTER_X = SVG_WIDTH / 2;
const CENTER_Y = SVG_HEIGHT / 2;
const UNITS_PER_KM = 7.4;
const KM_PER_DEG_LAT = 110.6;
const KM_PER_DEG_LNG = 109.3;

function projectLatLng(lat: number, lng: number) {
  const dxKm = (lng - RATHINAM_ORIGIN.lng) * KM_PER_DEG_LNG;
  const dyKm = (lat - RATHINAM_ORIGIN.lat) * KM_PER_DEG_LAT;
  const svgX = CENTER_X + dxKm * UNITS_PER_KM;
  const svgY = CENTER_Y - dyKm * UNITS_PER_KM;
  const distanceKm = Math.hypot(dxKm, dyKm);
  return {
    svgX,
    svgY,
    xPct: (svgX / SVG_WIDTH) * 100,
    yPct: (svgY / SVG_HEIGHT) * 100,
    dxKm,
    dyKm,
    distanceKm,
  };
}

function getCompassBearing(dxKm: number, dyKm: number): string {
  if (Math.hypot(dxKm, dyKm) < 0.4) return 'Center';
  const deg = (Math.atan2(dxKm, dyKm) * 180) / Math.PI;
  const norm = (deg + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(norm / 45) % 8];
}

function googleMapsPlaceUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function googleMapsDirectionsUrl(destLat: number, destLng: number) {
  return `https://www.google.com/maps/dir/?api=1&origin=${RATHINAM_ORIGIN.lat},${RATHINAM_ORIGIN.lng}&destination=${destLat},${destLng}`;
}

type PlaceCategory = 'anchor' | 'education' | 'library' | 'shop' | 'medical' | 'transit' | 'town' | 'nature';

interface CoimbatoreLandmark {
  id: string;
  name: string;
  shortLabel: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  minZoomForLabel: number;
  routeHighway: string;
  hoursOrInfo: string;
  description: string;
  highlights: string[];
  mapsQuery: string;
}

const COIMBATORE_50KM_PLACES: CoimbatoreLandmark[] = [
  {
    id: 'cbe-rathinam',
    name: 'Rathinam College & Techzone Campus',
    shortLabel: 'Rathinam Clg • 0 km',
    category: 'anchor',
    lat: 10.9346,
    lng: 76.9786,
    minZoomForLabel: 0.5,
    routeHighway: 'NH 83 Pollachi Main Rd • Eachanari',
    hoursOrInfo: 'Main Campus Center • 24x7 Security Gate',
    description:
      'Center anchor of the Coimbatore 50 km CampusVerse map. Integrated Arts, Science, Engineering & IT SEZ Techzone in Eachanari.',
    highlights: ['0.0 km Center', 'NH 83 Frontage', 'SEZ Tech Park', 'Innovation Block'],
    mapsQuery: 'Rathinam College of Arts and Science, Eachanari, Coimbatore',
  },
  // Libraries
  {
    id: 'cbe-lib-rathinam',
    name: 'Rathinam Central Digital Library',
    shortLabel: 'Rathinam Library',
    category: 'library',
    lat: 10.9372,
    lng: 76.9802,
    minZoomForLabel: 1.9,
    routeHighway: 'Pollachi Main Rd • Inside Campus North',
    hoursOrInfo: 'Open 8:00 AM – 10:00 PM (Exam Wi-Fi Zone)',
    description: 'High-speed Wi-Fi study hall, IEEE/Springer digital journals, and silent group pods right inside Techzone.',
    highlights: ['0.3 km NE', 'Wi-Fi Study Pods', 'IEEE Digital Access'],
    mapsQuery: 'Rathinam Central Library, Eachanari, Coimbatore',
  },
  {
    id: 'cbe-lib-central',
    name: 'Coimbatore District Central Library',
    shortLabel: 'District Library',
    category: 'library',
    lat: 10.9965,
    lng: 76.9602,
    minZoomForLabel: 1.65,
    routeHighway: 'Big Bazaar St / Town Hall Rd',
    hoursOrInfo: 'Open 8:00 AM – 8:00 PM (Govt Free Pass)',
    description: 'Historic public central library near Town Hall / Ukkadam stocked with UPSC, GATE, TNPSC, and engineering volumes.',
    highlights: ['7.1 km N', 'Quiet Reading Hall', 'Competitive Exam Books'],
    mapsQuery: 'District Central Library, Coimbatore, Tamil Nadu',
  },
  {
    id: 'cbe-lib-psg',
    name: 'PSG Tech GRD Memorial Library',
    shortLabel: 'PSG Library',
    category: 'library',
    lat: 11.0246,
    lng: 77.0028,
    minZoomForLabel: 1.65,
    routeHighway: 'Avinashi Rd • Peelamedu',
    hoursOrInfo: '8:00 AM – 9:00 PM (Academic Pass)',
    description: 'Premier technical reference library & e-journal center along Avinashi Road.',
    highlights: ['10.3 km NNE', 'CS & Robotics Journals', 'Avinashi Rd Bus'],
    mapsQuery: 'GRD Memorial Library PSG Tech, Peelamedu, Coimbatore',
  },
  {
    id: 'cbe-lib-bu',
    name: 'Bharathiar University Arignar Anna Library',
    shortLabel: 'Bharathiar Library',
    category: 'library',
    lat: 11.0385,
    lng: 76.8792,
    minZoomForLabel: 1.6,
    routeHighway: 'Marudhamalai Main Rd',
    hoursOrInfo: '8:30 AM – 7:30 PM (Research & PhD Wing)',
    description: 'Peaceful hillside research library housing theses, Shodhganga archives, and AI/Science journals.',
    highlights: ['15.8 km NW', 'Thesis Archive', 'Marudhamalai Route'],
    mapsQuery: 'Bharathiar University Central Library, Coimbatore',
  },
  // Education & Coaching Centers
  {
    id: 'cbe-edu-karpagam',
    name: 'Karpagam Academy & Tech Corridor',
    shortLabel: 'Karpagam Clg',
    category: 'education',
    lat: 10.892,
    lng: 76.993,
    minZoomForLabel: 1.65,
    routeHighway: 'NH 83 Eachanari–Pollachi Rd',
    hoursOrInfo: 'South Tech Campus Hub',
    description: 'Major neighboring engineering & arts university hub south of Rathinam along Pollachi Main Road.',
    highlights: ['5.0 km S', 'Pollachi Highway', 'Inter-College Events'],
    mapsQuery: 'Karpagam Academy of Higher Education, Eachanari, Coimbatore',
  },
  {
    id: 'cbe-edu-amrita',
    name: 'Amrita Vishwa Vidyapeetham (Ettimadai)',
    shortLabel: 'Amrita Univ',
    category: 'education',
    lat: 10.9026,
    lng: 76.9006,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 544 Ettimadai Hill Loop',
    hoursOrInfo: 'Multi-Disciplinary Deemed University',
    description: 'Renowned foothill engineering campus at Ettimadai 9.2 km southwest near the Kerala pass.',
    highlights: ['9.2 km SW', 'Cybersecurity & Robotics', 'Ettimadai Train Stop'],
    mapsQuery: 'Amrita Vishwa Vidyapeetham, Ettimadai, Coimbatore',
  },
  {
    id: 'cbe-edu-skcet',
    name: 'Kovaipudur • Sri Krishna Education Belt',
    shortLabel: 'Kovaipudur Ed Hub',
    category: 'education',
    lat: 10.936,
    lng: 76.912,
    minZoomForLabel: 1.0,
    routeHighway: 'Kovaipudur–Perur Main Rd',
    hoursOrInfo: 'Foothills Student Hostel & College Belt',
    description: 'Breezy western education & hostel suburb home to SKCET, VLB, and tech student PGs.',
    highlights: ['7.3 km W', 'Student Hostels', 'Hillside Cafés'],
    mapsQuery: 'Kovaipudur, Coimbatore, Tamil Nadu',
  },
  {
    id: 'cbe-edu-coaching',
    name: 'Gandhipuram GATE / UPSC / Coding Center',
    shortLabel: 'CBD Coaching Hub',
    category: 'education',
    lat: 11.0185,
    lng: 76.9665,
    minZoomForLabel: 1.7,
    routeHighway: '100 Feet Rd × Crosscut Rd',
    hoursOrInfo: '7:00 AM – 9:00 PM (Weekend & Evening Batches)',
    description: 'Dense cluster of GATE, CAT, UPSC, IELTS, and full-stack software training institutes.',
    highlights: ['9.4 km N', 'Direct Bus from Rathinam', 'Study Materials'],
    mapsQuery: 'Gandhipuram 100 Feet Road, Coimbatore',
  },
  {
    id: 'cbe-edu-tnau',
    name: 'TNAU (Tamil Nadu Agricultural University)',
    shortLabel: 'TNAU Campus',
    category: 'education',
    lat: 11.012,
    lng: 76.935,
    minZoomForLabel: 1.5,
    routeHighway: 'Lawley Rd × Marudhamalai Rd',
    hoursOrInfo: 'Botanical & AgriTech Research University',
    description: 'Iconic green campus with agri-drone research, botanical gardens, and startup incubators.',
    highlights: ['9.8 km NNW', 'AgriTech Incubator', 'Botanical Park'],
    mapsQuery: 'Tamil Nadu Agricultural University, Coimbatore',
  },
  {
    id: 'cbe-edu-saravanampatti',
    name: 'Saravanampatti IT SEZ • KCT & SNS',
    shortLabel: 'Saravanampatti',
    category: 'education',
    lat: 11.079,
    lng: 77.001,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 948 Sathyamangalam Rd',
    hoursOrInfo: 'IT Park + Engineering Campus Belt',
    description: 'North Coimbatore tech & college hub (CHIL SEZ, Cognizant, Bosch, KCT, SNS) rich with internships.',
    highlights: ['16.2 km N', 'CHIL SEZ IT Park', 'Hackathons & Internships'],
    mapsQuery: 'Saravanampatti IT Park, Coimbatore, Tamil Nadu',
  },
  // Shops, Markets, Malls & Print Essentials
  {
    id: 'cbe-shop-eachanari',
    name: 'Eachanari Stationery, Xerox & Hostel Bazaar',
    shortLabel: 'Eachanari Shops',
    category: 'shop',
    lat: 10.9465,
    lng: 76.9795,
    minZoomForLabel: 1.85,
    routeHighway: 'NH 83 Eachanari Junction',
    hoursOrInfo: 'Open 7:00 AM – 10:30 PM Daily',
    description: 'Immediate student shops right outside Rathinam: thesis binding/print shops, lab coats, pharmacies, ATMs & late-night tea.',
    highlights: ['1.3 km N', 'Print & Project Binding', 'Budget Student Mess'],
    mapsQuery: 'Eachanari Market, Pollachi Road, Coimbatore',
  },
  {
    id: 'cbe-shop-sundarapuram',
    name: 'Sundarapuram Bazaar & Kurichi Tank',
    shortLabel: 'Sundarapuram Shops',
    category: 'shop',
    lat: 10.971,
    lng: 76.97,
    minZoomForLabel: 1.75,
    routeHighway: 'NH 83 Pollachi–Ukkadam Rd',
    hoursOrInfo: 'Supermarkets, Bakery & PG Hub',
    description: 'Bustling retail, supermarket, electronics repair, and PG hostel strip north of Eachanari.',
    highlights: ['4.1 km N', 'Groceries & Hostels', 'Kurichi Lake Walk'],
    mapsQuery: 'Sundarapuram Market, Coimbatore, Tamil Nadu',
  },
  {
    id: 'cbe-shop-townhall',
    name: 'Kovai Book Street & Town Hall Market',
    shortLabel: 'Book St & Town Hall',
    category: 'shop',
    lat: 10.999,
    lng: 76.9605,
    minZoomForLabel: 1.7,
    routeHighway: 'Oppanakara St / Raja St',
    hoursOrInfo: 'Second-hand & New Textbooks • Lab Kits',
    description: 'Coimbatore’s famous Oppanakara & Raja Street bookshops, Arduino/IoT parts wholesale, and clothing bazaar.',
    highlights: ['7.4 km N', 'Engineering Textbooks', 'Electronics Components'],
    mapsQuery: 'Town Hall Oppanakara Street, Coimbatore',
  },
  {
    id: 'cbe-shop-crosscut',
    name: 'Crosscut & 100 Ft Rd Laptop/Tech Market',
    shortLabel: '100 Ft Tech Shops',
    category: 'shop',
    lat: 11.0195,
    lng: 76.9615,
    minZoomForLabel: 1.6,
    routeHighway: '100 Feet Rd × Crosscut Rd, Gandhipuram',
    hoursOrInfo: '10:00 AM – 9:30 PM',
    description: 'Top spot for laptops, SSD upgrades, microcontroller parts, camera rentals, and student gear.',
    highlights: ['9.6 km N', 'Laptop Service & Parts', 'Gadgets & Accessories'],
    mapsQuery: '100 Feet Road Gandhipuram Computer Market, Coimbatore',
  },
  {
    id: 'cbe-shop-brookefields',
    name: 'Brookefields Mall & RS Puram Cafés',
    shortLabel: 'Brookefields Mall',
    category: 'shop',
    lat: 11.0086,
    lng: 76.9598,
    minZoomForLabel: 1.0,
    routeHighway: 'Krishnasamy Rd / Brookebond Rd',
    hoursOrInfo: '10:00 AM – 10:30 PM (Mall, Multiplex & Food Court)',
    description: 'Central Coimbatore mall, cinemas, co-working cafés, and weekend hangout hub by RS Puram.',
    highlights: ['8.4 km N', 'Food Court & Cinemas', 'RS Puram Cafés'],
    mapsQuery: 'Brookefields Mall, Coimbatore',
  },
  {
    id: 'cbe-shop-funmall',
    name: 'Fun Republic Mall & TIDEL Tech Plaza',
    shortLabel: 'Fun Mall / TIDEL',
    category: 'shop',
    lat: 11.0249,
    lng: 77.0196,
    minZoomForLabel: 1.55,
    routeHighway: 'Avinashi Rd • Peelamedu',
    hoursOrInfo: '10:00 AM – 10:30 PM',
    description: 'Major eastern shopping mall right beside TIDEL Park, startups, and Hope College junction.',
    highlights: ['11.0 km NNE', 'Avinashi Rd Highway', 'Startup Hangouts'],
    mapsQuery: 'Fun Republic Mall, Avinashi Road, Coimbatore',
  },
  {
    id: 'cbe-shop-prozone',
    name: 'Prozone Mall & Sathy Retail Corridor',
    shortLabel: 'Prozone Mall',
    category: 'shop',
    lat: 11.0544,
    lng: 76.9942,
    minZoomForLabel: 1.0,
    routeHighway: 'Sathy Rd • Saravanampatti Approach',
    hoursOrInfo: '10:00 AM – 10:30 PM',
    description: 'North Coimbatore’s largest open-air mall serving Saravanampatti IT Park & college hostels.',
    highlights: ['13.4 km N', 'Hypermarket & IMAX', 'Sathy Rd Bus'],
    mapsQuery: 'Prozone Mall, Sathy Road, Coimbatore',
  },
  // Medical & Transit Essentials
  {
    id: 'cbe-med-cmch',
    name: 'Coimbatore Medical College Hospital (CMCH)',
    shortLabel: 'CMCH Hospital',
    category: 'medical',
    lat: 10.9964,
    lng: 76.9708,
    minZoomForLabel: 1.6,
    routeHighway: 'Trichy Rd • Near Railway Jn',
    hoursOrInfo: '24x7 Emergency & Trauma Care',
    description: 'Major 24x7 government teaching hospital just off Trichy Road & Railway Station.',
    highlights: ['6.9 km N', '24x7 Emergency', 'Trichy Rd Access'],
    mapsQuery: 'Coimbatore Medical College Hospital, Trichy Road, Coimbatore',
  },
  {
    id: 'cbe-med-kmch',
    name: 'KMCH & PSG Hospitals Emergency Hubs',
    shortLabel: 'KMCH / PSG Med',
    category: 'medical',
    lat: 11.0412,
    lng: 77.0405,
    minZoomForLabel: 1.0,
    routeHighway: 'Avinashi Rd • Sitra / Peelamedu',
    hoursOrInfo: '24x7 Multi-Specialty Emergency',
    description: 'Leading eastern multi-specialty medical campus right along Avinashi Road near Airport.',
    highlights: ['13.6 km NE', '24x7 Ambulance', 'Near CJB Airport'],
    mapsQuery: 'KMCH Hospital, Avinashi Road, Coimbatore',
  },
  {
    id: 'cbe-trn-ukkadam',
    name: 'Ukkadam & Podanur Railway/Bus Hub',
    shortLabel: 'Ukkadam Hub',
    category: 'transit',
    lat: 10.992,
    lng: 76.961,
    minZoomForLabel: 1.7,
    routeHighway: 'NH 83 × Bypass Interchange',
    hoursOrInfo: '24x7 Bus & Auto Terminus',
    description: 'Nearest major bus hub north of Rathinam connecting Pollachi, Palakkad, and city buses every 5 minutes.',
    highlights: ['6.7 km N', 'Podanur Rail 2 km E', 'Pollachi & Town Buses'],
    mapsQuery: 'Ukkadam Bus Stand, Coimbatore',
  },
  {
    id: 'cbe-trn-cbejn',
    name: 'Coimbatore Junction Railway Station',
    shortLabel: 'CBE Railway Jn',
    category: 'transit',
    lat: 10.997,
    lng: 76.9665,
    minZoomForLabel: 1.6,
    routeHighway: 'State Bank Rd • City Center',
    hoursOrInfo: '24x7 Express Trains (Chennai / Bengaluru / Kochi)',
    description: 'Primary railway junction just 7.1 km north of Rathinam College along Pollachi–State Bank road.',
    highlights: ['7.1 km N', 'Vande Bharat Hub', 'Prepaid Auto Stand'],
    mapsQuery: 'Coimbatore Junction Railway Station',
  },
  {
    id: 'cbe-trn-airport',
    name: 'Coimbatore International Airport (CJB)',
    shortLabel: 'Airport (CJB)',
    category: 'transit',
    lat: 11.0298,
    lng: 77.0434,
    minZoomForLabel: 1.0,
    routeHighway: 'Avinashi Rd • Sitra Peelamedu',
    hoursOrInfo: '24x7 Domestic & International Terminal',
    description: 'Airport gateway serving hackathon visitors & startups via Avinashi Road or L&T Bypass.',
    highlights: ['12.7 km NE', '25 min via Bypass', 'RedTaxi / Bus'],
    mapsQuery: 'Coimbatore International Airport',
  },
  {
    id: 'cbe-trn-walayar',
    name: 'Walayar Checkpost (TN–Kerala Border)',
    shortLabel: 'Walayar Border',
    category: 'transit',
    lat: 10.848,
    lng: 76.845,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 544 Palakkad Gap',
    hoursOrInfo: '24x7 Interstate Highway Gate',
    description: 'Scenic Palakkad Gap border pass 17.5 km southwest connecting Coimbatore with Kerala.',
    highlights: ['17.5 km SW', 'Kerala Border', 'NH 544 4-Lane'],
    mapsQuery: 'Walayar Checkpost, Tamil Nadu Kerala Border',
  },
  // Outer 15-50 km Towns & Scenic Campuses
  {
    id: 'cbe-twn-kinathukadavu',
    name: 'Kinathukadavu (NH 83 South)',
    shortLabel: 'Kinathukadavu',
    category: 'town',
    lat: 10.822,
    lng: 77.018,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 83 Coimbatore–Pollachi Hwy',
    hoursOrInfo: 'Southern Commuter & Market Town',
    description: 'Growing residential & farm-market town midway between Rathinam College and Pollachi.',
    highlights: ['13.2 km S', '4-Lane NH 83', 'Direct Pollachi Buses'],
    mapsQuery: 'Kinathukadavu, Tamil Nadu',
  },
  {
    id: 'cbe-nat-isha',
    name: 'Velliangiri Foothills & Isha Yoga',
    shortLabel: 'Isha / Velliangiri',
    category: 'nature',
    lat: 10.977,
    lng: 76.736,
    minZoomForLabel: 1.0,
    routeHighway: 'Siruvani–Poondi Foothill Rd',
    hoursOrInfo: '6:00 AM – 8:00 PM Daily',
    description: 'Iconic Velliangiri peaks, Adiyogi statue, and Siruvani reserve foothills 26.9 km west.',
    highlights: ['26.9 km W', 'Velliangiri Hills', 'Weekend Trips'],
    mapsQuery: 'Isha Yoga Center Adiyogi, Coimbatore',
  },
  {
    id: 'cbe-twn-sulur',
    name: 'Sulur • Aero & Textile Town',
    shortLabel: 'Sulur',
    category: 'town',
    lat: 11.028,
    lng: 77.125,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 81 Trichy–Coimbatore Rd',
    hoursOrInfo: 'Trichy Hwy Eastern Town',
    description: 'Eastern educational & Air Force station town 19 km ENE along NH 81.',
    highlights: ['19.1 km ENE', 'Aero Colleges', 'NH 81 Highway'],
    mapsQuery: 'Sulur, Coimbatore, Tamil Nadu',
  },
  {
    id: 'cbe-twn-karumathampatti',
    name: 'Karumathampatti Industrial Belt',
    shortLabel: 'Karumathampatti',
    category: 'town',
    lat: 11.106,
    lng: 77.177,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 544 Avinashi Highway',
    hoursOrInfo: 'Northeast College & Tech Strip',
    description: 'Busy industrial, engineering, and highway town along NH 544 toward Avinashi.',
    highlights: ['28.8 km NE', 'NH 544 4-Lane', 'Manufacturing Units'],
    mapsQuery: 'Karumathampatti, Tamil Nadu',
  },
  {
    id: 'cbe-twn-pollachi',
    name: 'Pollachi (Coconut City • NH 83)',
    shortLabel: 'Pollachi',
    category: 'town',
    lat: 10.658,
    lng: 77.008,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 83 Straight South from Rathinam',
    hoursOrInfo: 'Major South Satellite City & Colleges',
    description: 'Agricultural & engineering commuter hub 30.8 km straight south of Rathinam on Pollachi Main Road.',
    highlights: ['30.8 km S', 'Direct NH 83 Bus', 'Valparai & Topslip Hub'],
    mapsQuery: 'Pollachi, Tamil Nadu',
  },
  {
    id: 'cbe-twn-palladam',
    name: 'Palladam (NH 81 East)',
    shortLabel: 'Palladam',
    category: 'town',
    lat: 10.992,
    lng: 77.285,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 81 Coimbatore–Tiruppur Link',
    hoursOrInfo: 'Commercial Junction',
    description: 'Agro-textile junction 34 km due east bridging Coimbatore, Tiruppur, and Udumalpet.',
    highlights: ['34.1 km E', 'NH 81 Route', 'Tiruppur Feeder'],
    mapsQuery: 'Palladam, Tamil Nadu',
  },
  {
    id: 'cbe-twn-karamadai',
    name: 'Karamadai (Mettupalayam Hwy)',
    shortLabel: 'Karamadai',
    category: 'town',
    lat: 11.244,
    lng: 76.96,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 181 Mettupalayam Rd',
    hoursOrInfo: 'Northern Highway Town',
    description: 'Heritage temple town along the NH 181 corridor heading north toward Nilgiris.',
    highlights: ['34.4 km N', 'NH 181 Hwy', 'Suburban Rail'],
    mapsQuery: 'Karamadai, Coimbatore, Tamil Nadu',
  },
  {
    id: 'cbe-twn-annur',
    name: 'Annur (Sathy Road Corridor)',
    shortLabel: 'Annur',
    category: 'town',
    lat: 11.233,
    lng: 77.106,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 948 Sathyamangalam Hwy',
    hoursOrInfo: 'Northern Industrial Town',
    description: 'Fast-growing textile and industrial hub 35.9 km NNE along Sathy Road.',
    highlights: ['35.9 km NNE', 'NH 948 Corridor', 'Sathy Route'],
    mapsQuery: 'Annur, Tamil Nadu',
  },
  {
    id: 'cbe-twn-palakkad',
    name: 'Palakkad Town (Kerala • Fort)',
    shortLabel: 'Palakkad (KL)',
    category: 'town',
    lat: 10.786,
    lng: 76.654,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 544 via Walayar',
    hoursOrInfo: 'Kerala Interstate City',
    description: 'Kerala border hub (~39 km WSW) housing IIT Palakkad transit routes, historic Fort, and rail links.',
    highlights: ['39.0 km WSW', 'Palakkad Jn', 'IIT Palakkad Link'],
    mapsQuery: 'Palakkad, Kerala',
  },
  {
    id: 'cbe-twn-mettupalayam',
    name: 'Mettupalayam • Ooty Hill Gateway',
    shortLabel: 'Mettupalayam',
    category: 'town',
    lat: 11.299,
    lng: 76.938,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 181 Nilgiris Foothills',
    hoursOrInfo: 'Ooty Heritage Toy Train Hub',
    description: 'Foothill gateway to Coonoor & Ooty beside the Bhavani River ~40.7 km north of Rathinam.',
    highlights: ['40.7 km N', 'Nilgiri Mountain Rail', 'Bhavani River'],
    mapsQuery: 'Mettupalayam, Tamil Nadu',
  },
  {
    id: 'cbe-twn-avinashi',
    name: 'Avinashi (NH 544 East)',
    shortLabel: 'Avinashi',
    category: 'town',
    lat: 11.192,
    lng: 77.268,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 544 Salem Express Hwy',
    hoursOrInfo: 'East Heritage & Textile Hub',
    description: 'Highway hub connecting Coimbatore, Tiruppur, and Erode at 42.5 km northeast.',
    highlights: ['42.5 km NE', 'NH 544 Express', 'Avinashiappan Temple'],
    mapsQuery: 'Avinashi, Tamil Nadu',
  },
  {
    id: 'cbe-twn-tiruppur',
    name: 'Tiruppur (Knitwear Capital)',
    shortLabel: 'Tiruppur',
    category: 'town',
    lat: 11.108,
    lng: 77.341,
    minZoomForLabel: 1.0,
    routeHighway: 'NH 544 via Avinashi / Palladam',
    hoursOrInfo: 'Major Apparel & Tech Hub',
    description: 'India’s knitwear export city situated 44 km ENE inside the 50 km Rathinam radius.',
    highlights: ['44.0 km ENE', 'Rail & Apparel Hub', 'Noyyal Basin'],
    mapsQuery: 'Tiruppur, Tamil Nadu',
  },
  {
    id: 'cbe-nat-aliyar',
    name: 'Aliyar Reservoir & Anaimalai Hills',
    shortLabel: 'Aliyar Dam',
    category: 'nature',
    lat: 10.489,
    lng: 76.972,
    minZoomForLabel: 1.0,
    routeHighway: 'Pollachi–Valparai Road',
    hoursOrInfo: '8:00 AM – 6:00 PM Daily',
    description: 'Scenic Anaimalai foothill dam & Monkey Falls route right at the 49.4 km southern boundary.',
    highlights: ['49.4 km S', 'Anaimalai Reserve', 'College Weekend Trip'],
    mapsQuery: 'Aliyar Dam Reservoir Park, Tamil Nadu',
  },
];

// Coimbra student positions mapped cleanly across Coimbatore 50 km zones
const COIMBATORE_STUDENT_SPOTS: Record<
  string,
  {
    lat: number;
    lng: number;
    areaLabel: string;
    zoneLabel: string;
    mapsQuery: string;
  }
> = {
  'usr-aarav': {
    lat: 10.9346,
    lng: 76.9786,
    areaLabel: 'Eachanari • Rathinam Techzone',
    zoneLabel: 'Rathinam AI & Innovation Block',
    mapsQuery: 'Rathinam Techzone Campus, Eachanari, Coimbatore',
  },
  'usr-ananya': {
    lat: 10.9465,
    lng: 76.9825,
    areaLabel: 'Eachanari Library Wing',
    zoneLabel: 'Rathinam Digital Library & Bazaar',
    mapsQuery: 'Eachanari, Pollachi Main Road, Coimbatore',
  },
  'usr-ishaan': {
    lat: 10.971,
    lng: 76.9705,
    areaLabel: 'Sundarapuram',
    zoneLabel: 'Kurichi Tankfront • NH 83',
    mapsQuery: 'Sundarapuram, Coimbatore, Tamil Nadu',
  },
  'usr-sneha': {
    lat: 10.892,
    lng: 76.993,
    areaLabel: 'Malumichampatti',
    zoneLabel: 'Karpagam–Eachanari Tech Corridor',
    mapsQuery: 'Malumichampatti, Coimbatore, Tamil Nadu',
  },
  'usr-maya': {
    lat: 11.0249,
    lng: 77.0196,
    areaLabel: 'Peelamedu • TIDEL / Fun Mall',
    zoneLabel: 'Avinashi Rd Startup Studio',
    mapsQuery: 'Fun Republic Mall Peelamedu, Coimbatore',
  },
  'usr-rohan': {
    lat: 11.079,
    lng: 77.001,
    areaLabel: 'Saravanampatti',
    zoneLabel: 'CHIL SEZ Robotics & IT Hub',
    mapsQuery: 'Saravanampatti IT Park, Coimbatore',
  },
  'usr-kabir': {
    lat: 10.659,
    lng: 77.009,
    areaLabel: 'Pollachi • NH 83',
    zoneLabel: 'Pollachi IoT & Sensor Squad (30.8 km)',
    mapsQuery: 'Pollachi, Tamil Nadu',
  },
  'usr-dr-meera': {
    lat: 10.936,
    lng: 76.912,
    areaLabel: 'Kovaipudur Foothills',
    zoneLabel: 'Faculty Research Enclave (7.3 km W)',
    mapsQuery: 'Kovaipudur, Coimbatore, Tamil Nadu',
  },
};

function getStudentCoimbatoreCoords(userId: string, index: number) {
  if (COIMBATORE_STUDENT_SPOTS[userId]) {
    return COIMBATORE_STUDENT_SPOTS[userId];
  }
  const fallbackSpots = [
    { lat: 11.0168, lng: 76.9558, areaLabel: 'Gandhipuram', zoneLabel: 'Coimbatore Central Hub', mapsQuery: 'Gandhipuram, Coimbatore' },
    { lat: 11.028, lng: 77.125, areaLabel: 'Sulur', zoneLabel: 'East Aero Corridor', mapsQuery: 'Sulur, Coimbatore' },
    { lat: 11.108, lng: 77.341, areaLabel: 'Tiruppur', zoneLabel: 'Tiruppur Startup Node', mapsQuery: 'Tiruppur, Tamil Nadu' },
  ];
  return fallbackSpots[index % fallbackSpots.length];
}

interface MapPreset {
  id: string;
  label: string;
  lat: number;
  lng: number;
  zoom: number;
}

const COIMBATORE_PRESETS: MapPreset[] = [
  { id: 'full-50km', label: '🎯 Full 50 km Ring', lat: 10.9346, lng: 76.9786, zoom: 1.0 },
  { id: 'rathinam-5km', label: '🏫 Rathinam (5 km)', lat: 10.938, lng: 76.978, zoom: 2.75 },
  { id: 'cbd-peelamedu', label: '🏙️ CBD, Libraries & Shops', lat: 11.01, lng: 76.978, zoom: 2.25 },
  { id: 'pollachi-south', label: '🌴 Pollachi (S)', lat: 10.74, lng: 76.995, zoom: 1.75 },
  { id: 'north-hills', label: '⛰️ MTP & Isha (NW)', lat: 11.13, lng: 76.87, zoom: 1.6 },
  { id: 'east-tiruppur', label: '🏭 Tiruppur & Sulur (E)', lat: 11.1, lng: 77.21, zoom: 1.7 },
];

const RADIUS_RINGS = [
  { km: 5, label: '5 km', color: 'rgba(34, 211, 238, 0.48)', dash: '4 4' },
  { km: 10, label: '10 km', color: 'rgba(168, 85, 247, 0.42)', dash: '5 5' },
  { km: 25, label: '25 km', color: 'rgba(236, 72, 153, 0.36)', dash: '6 5' },
  { km: 50, label: '50 km Radius', color: 'rgba(56, 189, 248, 0.58)', dash: '8 4' },
];

function buildPolyline(coords: [number, number][]) {
  return coords
    .map(([lat, lng]) => {
      const p = projectLatLng(lat, lng);
      return `${p.svgX.toFixed(1)},${p.svgY.toFixed(1)}`;
    })
    .join(' ');
}

type CategoryFilter = 'all' | 'library' | 'education' | 'shop' | 'medical_transit' | '5km' | 'friends';

export const WorldSnapMapView: React.FC = () => {
  const {
    users,
    colleges,
    currentUser,
    connectedUserIds,
    toggleConnectUser,
    friendIds,
    toggleFriendUser,
    nearbyPresences,
    updateMySnapPresence,
    sendMeetupWave,
    openDirectChatWithUser,
  } = useCampus();

  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activePresetId, setActivePresetId] = useState<string>('full-50km');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [drawerTab, setDrawerTab] = useState<'places' | 'students'>('places');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showListDrawer, setShowListDrawer] = useState(true);
  const [showHighways, setShowHighways] = useState(true);
  const [showRings, setShowRings] = useState(true);
  const [showPlaces, setShowPlaces] = useState(true);
  const [showStudents, setShowStudents] = useState(true);
  const [is3DRelief, setIs3DRelief] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number>(50);
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const myPresence = nearbyPresences.find((p) => p.userId === currentUser.id);
  const isGhostMode = !myPresence || myPresence.visibilityScope === 'ghost';

  const flyToLatLng = (lat: number, lng: number, targetZoom: number, presetId?: string) => {
    const p = projectLatLng(lat, lng);
    setZoom(targetZoom);
    setPan({
      x: 50 - p.xPct,
      y: 50 - p.yPct,
    });
    if (presetId) setActivePresetId(presetId);
  };

  const projectedPlaces = useMemo(() => {
    return COIMBATORE_50KM_PLACES.map((place) => {
      const proj = projectLatLng(place.lat, place.lng);
      return {
        ...place,
        ...proj,
        bearing: getCompassBearing(proj.dxKm, proj.dyKm),
      };
    }).filter((place) => {
      if (place.category !== 'anchor' && place.distanceKm > radiusKm) return false;
      if (categoryFilter === '5km' && place.distanceKm > 6) return false;
      if (categoryFilter === 'library' && place.category !== 'library' && place.category !== 'anchor') return false;
      if (categoryFilter === 'education' && place.category !== 'education' && place.category !== 'anchor') return false;
      if (categoryFilter === 'shop' && place.category !== 'shop' && place.category !== 'anchor') return false;
      if (
        categoryFilter === 'medical_transit' &&
        place.category !== 'medical' &&
        place.category !== 'transit' &&
        place.category !== 'anchor'
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          place.name.toLowerCase().includes(q) ||
          place.shortLabel.toLowerCase().includes(q) ||
          place.category.toLowerCase().includes(q) ||
          place.routeHighway.toLowerCase().includes(q) ||
          place.description.toLowerCase().includes(q) ||
          place.highlights.some((h) => h.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [categoryFilter, searchQuery, radiusKm]);

  const visibleStudents = useMemo(() => {
    return nearbyPresences
      .map((presence, idx) => {
        const user = users.find((u) => u.id === presence.userId);
        const college = user ? colleges.find((c) => c.id === user.collegeId) : undefined;
        if (!user || !college || presence.visibilityScope === 'ghost') return null;

        const cbe = getStudentCoimbatoreCoords(user.id, idx);
        const proj = projectLatLng(cbe.lat, cbe.lng);
        return {
          presence,
          user,
          college,
          cbe,
          ...proj,
          bearing: getCompassBearing(proj.dxKm, proj.dyKm),
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .filter((item) => {
        if (item.user.id !== currentUser.id && item.distanceKm > radiusKm) return false;
        if (categoryFilter === 'friends' && !friendIds.includes(item.user.id) && item.user.id !== currentUser.id) {
          return false;
        }
        if (categoryFilter === '5km' && item.distanceKm > 6) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hit =
            item.user.fullName.toLowerCase().includes(q) ||
            item.user.department.toLowerCase().includes(q) ||
            item.cbe.areaLabel.toLowerCase().includes(q) ||
            item.cbe.zoneLabel.toLowerCase().includes(q) ||
            item.user.skills.some((s) => s.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      });
  }, [nearbyPresences, users, colleges, categoryFilter, searchQuery, friendIds, currentUser.id, radiusKm]);

  // Major Highways & Arterial Coimbatore City Roads
  const highwayPaths = useMemo(
    () => [
      {
        id: 'nh83-pollachi',
        label: 'NH 83 • Pollachi Main Rd',
        badgeLat: 10.745,
        badgeLng: 77.015,
        color: '#f59e0b',
        width: 3.1,
        points: buildPolyline([
          [11.0168, 76.9558],
          [10.996, 76.961],
          [10.971, 76.97],
          [10.9485, 76.9815],
          [10.9346, 76.9786],
          [10.902, 76.989],
          [10.822, 77.018],
          [10.658, 77.008],
          [10.489, 76.972],
        ]),
      },
      {
        id: 'nh544-bypass',
        label: 'NH 544 • L&T Bypass',
        badgeLat: 10.875,
        badgeLng: 76.895,
        color: '#22d3ee',
        width: 3.3,
        points: buildPolyline([
          [10.786, 76.654],
          [10.848, 76.845],
          [10.904, 76.942],
          [10.9485, 76.9815],
          [10.995, 77.065],
          [11.069, 77.092],
          [11.106, 77.177],
          [11.192, 77.268],
        ]),
      },
      {
        id: 'avinashi-flyover',
        label: 'Avinashi Rd / Flyover',
        badgeLat: 11.028,
        badgeLng: 77.06,
        color: '#06b6d4',
        width: 2.6,
        points: buildPolyline([
          [10.997, 76.9665],
          [11.019, 76.988],
          [11.0249, 77.0196],
          [11.0412, 77.0405],
          [11.069, 77.092],
        ]),
      },
      {
        id: 'nh181-mtp',
        label: 'NH 181 • Mettupalayam Rd',
        badgeLat: 11.155,
        badgeLng: 76.925,
        color: '#a855f7',
        width: 2.5,
        points: buildPolyline([
          [11.0086, 76.9598],
          [11.075, 76.948],
          [11.16, 76.95],
          [11.244, 76.96],
          [11.299, 76.938],
        ]),
      },
      {
        id: 'nh81-trichy',
        label: 'NH 81 • Trichy Rd',
        badgeLat: 11.005,
        badgeLng: 77.215,
        color: '#ec4899',
        width: 2.5,
        points: buildPolyline([
          [10.9964, 76.9708],
          [10.999, 77.029],
          [11.028, 77.125],
          [11.01, 77.2],
          [10.992, 77.285],
        ]),
      },
      {
        id: 'nh948-sathy',
        label: 'NH 948 • Sathy Rd',
        badgeLat: 11.165,
        badgeLng: 77.065,
        color: '#34d399',
        width: 2.4,
        points: buildPolyline([
          [11.0185, 76.9665],
          [11.0544, 76.9942],
          [11.079, 77.001],
          [11.16, 77.055],
          [11.233, 77.106],
        ]),
      },
      {
        id: 'marudhamalai-bu',
        label: 'Marudhamalai Rd',
        badgeLat: 11.032,
        badgeLng: 76.91,
        color: '#818cf8',
        width: 2.0,
        points: buildPolyline([
          [11.0086, 76.9598],
          [11.012, 76.935],
          [11.0385, 76.8792],
        ]),
      },
      {
        id: 'kovaipudur-perur',
        label: 'Perur • Kovaipudur Rd',
        badgeLat: 10.955,
        badgeLng: 76.92,
        color: '#fb923c',
        width: 2.0,
        points: buildPolyline([
          [10.9965, 76.9602],
          [10.976, 76.914],
          [10.936, 76.912],
          [10.904, 76.942],
        ]),
      },
      {
        id: 'tiruppur-link',
        label: 'Tiruppur Link',
        badgeLat: 11.162,
        badgeLng: 77.32,
        color: '#38bdf8',
        width: 2.1,
        points: buildPolyline([
          [11.192, 77.268],
          [11.108, 77.341],
          [10.992, 77.285],
        ]),
      },
      {
        id: 'siruvani-isha',
        label: 'Siruvani / Isha Rd',
        badgeLat: 10.985,
        badgeLng: 76.788,
        color: '#4ade80',
        width: 2.0,
        points: buildPolyline([
          [10.996, 76.961],
          [10.976, 76.914],
          [10.992, 76.846],
          [10.977, 76.736],
        ]),
      },
    ],
    []
  );

  const riverAndBorderPaths = useMemo(
    () => ({
      noyyalRiver: buildPolyline([
        [10.98, 76.71],
        [10.982, 76.84],
        [10.976, 76.914],
        [10.992, 76.97],
        [10.995, 77.035],
        [11.04, 77.17],
        [11.104, 77.34],
      ]),
      bhavaniRiver: buildPolyline([
        [11.28, 76.84],
        [11.301, 76.938],
        [11.318, 77.005],
        [11.335, 77.14],
      ]),
      keralaBorder: buildPolyline([
        [11.25, 76.64],
        [11.09, 76.67],
        [10.95, 76.71],
        [10.848, 76.845],
        [10.74, 76.89],
        [10.56, 76.82],
      ]),
    }),
    []
  );

  const selectedPlace = COIMBATORE_50KM_PLACES.find((p) => p.id === selectedPlaceId) || null;
  const selectedPlaceProj = selectedPlace ? projectLatLng(selectedPlace.lat, selectedPlace.lng) : null;
  const selectedStudent = visibleStudents.find((s) => s.user.id === selectedUserId) || null;

  const toggleGhostMode = () => {
    const nextScope: SnapVisibilityMode = isGhostMode ? 'same_college_nearby' : 'ghost';
    updateMySnapPresence({
      approxZone: myPresence?.approxZone || 'Rathinam Techzone • AI Lab',
      xPct: myPresence?.xPct || 50,
      yPct: myPresence?.yPct || 50,
      moodStatus: myPresence?.moodStatus || 'Building at Rathinam 🚀',
      visibilityScope: nextScope,
      durationMinutes: 60,
    });
  };

  const activeGoogleMapsUrl = selectedStudent
    ? googleMapsPlaceUrl(selectedStudent.cbe.mapsQuery)
    : selectedPlace
    ? googleMapsPlaceUrl(selectedPlace.mapsQuery)
    : googleMapsPlaceUrl('Rathinam College Eachanari Coimbatore 50 km radius');

  const getPlaceBadgeIcon = (category: PlaceCategory) => {
    switch (category) {
      case 'anchor':
        return <Globe className="h-3.5 w-3.5 text-white" />;
      case 'library':
        return <BookOpen className="h-3 w-3 text-sky-300" />;
      case 'education':
        return <GraduationCap className="h-3 w-3 text-fuchsia-300" />;
      case 'shop':
        return <ShoppingBag className="h-3 w-3 text-amber-300" />;
      case 'medical':
        return <Hospital className="h-3 w-3 text-rose-300" />;
      case 'transit':
        return <Plane className="h-3 w-3 text-cyan-300" />;
      case 'nature':
        return <TreePine className="h-3 w-3 text-emerald-300" />;
      default:
        return <MapPin className="h-3 w-3 text-amber-300" />;
    }
  };

  const isFilteredCategory = categoryFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="mx-auto flex min-h-[620px] max-w-7xl flex-col gap-3 lg:h-[calc(100vh-7.5rem)]">
      {/* Top Coimbatore Map HUD */}
      <div className="glass-3d flex flex-col gap-2.5 rounded-3xl px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="ig-btn-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-lg">
              <MapPin className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-extrabold text-white">
                  Coimbatore 50 km Map • Around Rathinam College
                </h2>
                <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                  10.9346° N, 76.9786° E • Eachanari
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {COIMBATORE_50KM_PLACES.length} mapped roads, libraries, education centers, shops, hospitals & towns • {visibleStudents.length} live students
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search library, shop, NH road, college..."
                className="w-56 rounded-full border border-white/10 bg-slate-900/85 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
              />
            </div>

            <a
              href={activeGoogleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Google Maps
            </a>

            <button
              onClick={toggleGhostMode}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                isGhostMode
                  ? 'bg-slate-700 text-white ring-1 ring-white/25'
                  : 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {isGhostMode ? <EyeOff className="h-3.5 w-3.5" /> : <Radar className="h-3.5 w-3.5" />}
              {isGhostMode ? 'Ghost Mode' : 'Sharing Zone'}
            </button>
          </div>
        </div>

        {/* Clean Toolbar: Category Filters (Libraries, Education, Shops, Roads, Transit/Medical) + Map Layers */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setShowListDrawer((v) => !v)}
              className="flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/90 px-3 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
            >
              <Layers className="h-3.5 w-3.5 text-cyan-400" />
              {showListDrawer ? 'Hide Directory' : 'Show Directory'}
            </button>
            {[
              { id: 'all', label: 'All 50 km' },
              { id: 'library', label: 'Libraries' },
              { id: 'education', label: 'Education Hubs' },
              { id: 'shop', label: 'Shops & Malls' },
              { id: 'medical_transit', label: 'Medical & Transit' },
              { id: '5km', label: '≤ 5 km' },
              { id: 'friends', label: 'Friends' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setCategoryFilter(f.id as CategoryFilter)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  categoryFilter === f.id
                    ? 'ig-btn-gradient text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setShowHighways((v) => !v)}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                showHighways
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                  : 'border-white/10 bg-white/5 text-slate-400'
              }`}
            >
              <Route className="h-3 w-3" /> Roads & NH
            </button>
            <button
              onClick={() => setShowRings((v) => !v)}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                showRings
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/10 bg-white/5 text-slate-400'
              }`}
            >
              <Radar className="h-3 w-3" /> 50 km Rings
            </button>
            <button
              onClick={() => setShowPlaces((v) => !v)}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                showPlaces
                  ? 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200'
                  : 'border-white/10 bg-white/5 text-slate-400'
              }`}
            >
              <Building2 className="h-3 w-3" /> Places
            </button>
            <button
              type="button"
              onClick={() => setShowStudents((v) => !v)}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                showStudents
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-slate-400'
              }`}
            >
              <Users className="h-3 w-3" /> Students
            </button>
            <button
              type="button"
              aria-pressed={is3DRelief}
              onClick={() => setIs3DRelief((v) => !v)}
              className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                is3DRelief
                  ? 'ig-btn-gradient border-cyan-300/60 text-white'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Compass className="h-3 w-3" /> 3D Relief
            </button>

            <div className="flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-[11px]">
              <label htmlFor="radar-radius-slider" className="font-mono font-semibold text-cyan-200">
                Radius: {radiusKm} km
              </label>
              <input
                id="radar-radius-slider"
                type="range"
                min={5}
                max={50}
                step={5}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                aria-label="Campus radar distance filter in kilometers"
                className="h-1.5 w-20 cursor-pointer accent-cyan-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex min-h-0 flex-1 flex-col gap-3.5 lg:flex-row">
        {/* Docked Side Directory Drawer (Desktop docked + Mobile collapsible panel) */}
        {showListDrawer && (
          <div className="glass-3d flex max-h-60 w-full shrink-0 flex-col overflow-hidden rounded-3xl lg:max-h-none lg:w-80">
            <div className="border-b border-white/10 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-white">Rathinam 50 km Directory</span>
                <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                  NH 83 Center
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-900/80 p-1">
                <button
                  onClick={() => setDrawerTab('places')}
                  className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                    drawerTab === 'places' ? 'ig-btn-gradient text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Places ({projectedPlaces.length})
                </button>
                <button
                  onClick={() => setDrawerTab('students')}
                  className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                    drawerTab === 'students' ? 'ig-btn-gradient text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Students ({visibleStudents.length})
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
              {drawerTab === 'places' ? (
                projectedPlaces.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center text-xs text-slate-400">
                    No Coimbatore places match "{searchQuery}".
                  </div>
                ) : (
                  projectedPlaces.map((place) => {
                    const active = selectedPlaceId === place.id;
                    return (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => {
                          setSelectedPlaceId(place.id);
                          setSelectedUserId(null);
                          flyToLatLng(place.lat, place.lng, place.category === 'anchor' ? 2.6 : 2.15);
                        }}
                        className={`flex w-full items-start justify-between gap-2 rounded-2xl p-2.5 text-left transition ${
                          active ? 'bg-cyan-500/20 ring-1 ring-cyan-400/50' : 'hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-white">{place.name}</p>
                          <p className="truncate text-[10px] text-amber-300">{place.routeHighway}</p>
                          <p className="mt-0.5 truncate text-[10px] text-slate-400">{place.hoursOrInfo}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                          {place.distanceKm < 0.2 ? '0 km' : `${place.distanceKm.toFixed(1)} km ${place.bearing}`}
                        </span>
                      </button>
                    );
                  })
                )
              ) : visibleStudents.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center text-xs text-slate-400">
                  No visible peers match this filter right now.
                </div>
              ) : (
                visibleStudents.map((item) => {
                    const active = selectedUserId === item.user.id;
                    const isFriend = friendIds.includes(item.user.id);
                    return (
                      <button
                        key={item.user.id}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(item.user.id);
                          setSelectedPlaceId(null);
                          flyToLatLng(item.cbe.lat, item.cbe.lng, 2.3);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-2xl p-2 text-left transition ${
                          active ? 'bg-fuchsia-500/20 ring-1 ring-fuchsia-400/50' : 'hover:bg-white/[0.06]'
                        }`}
                      >
                        <SmartImage
                          src={item.user.avatarUrl}
                          alt={item.user.fullName}
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <p className="truncate text-xs font-bold text-white">{item.user.fullName}</p>
                            {isFriend && <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />}
                          </div>
                          <p className="truncate text-[10px] text-cyan-300">
                            {item.cbe.areaLabel} • {item.distanceKm.toFixed(1)} km {item.bearing}
                          </p>
                          <p className="truncate text-[10px] text-slate-400">{item.cbe.zoneLabel}</p>
                        </div>
                      </button>
                    );
                  })
              )}
            </div>
          </div>
        )}

          {/* Interactive Coimbatore 50 km Radar & Map Stage */}
          <div
            data-preserve-dark="true"
            className="relative flex min-h-[430px] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-3xl border border-white/15 bg-[#050814] shadow-2xl"
          >
          {/* Quick Sector Fly-To Presets */}
          <div className="absolute left-3 right-16 top-3 z-30 flex flex-wrap items-center gap-1.5">
            {COIMBATORE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => flyToLatLng(preset.lat, preset.lng, preset.zoom, preset.id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
                  activePresetId === preset.id
                    ? 'ig-btn-gradient border-white/30 text-white'
                    : 'border-white/15 bg-slate-950/85 text-slate-200 hover:border-fuchsia-400/60 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Zoom Controls + Compass Rose */}
          <div className="absolute right-3 top-3 z-30 flex flex-col items-center gap-1.5">
            <div className="mb-0.5 flex h-9 w-9 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-950/85 text-[9px] font-extrabold text-cyan-300 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-fuchsia-400" />
              <span>N</span>
            </div>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(5.5, Number((z + 0.5).toFixed(2))))}
              aria-label="Zoom in map"
              title="Zoom In"
              className="rounded-2xl border border-white/15 bg-slate-950/85 p-2 text-white backdrop-blur-md hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.5).toFixed(2))))}
              aria-label="Zoom out map"
              title="Zoom Out"
              className="rounded-2xl border border-white/15 bg-slate-950/85 p-2 text-white backdrop-blur-md hover:bg-slate-800"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => flyToLatLng(RATHINAM_ORIGIN.lat, RATHINAM_ORIGIN.lng, 1.0, 'full-50km')}
              aria-label="Reset map center to Rathinam College"
              title="Center on Rathinam College (50 km View)"
              className="rounded-2xl border border-white/15 bg-slate-950/85 p-2 text-cyan-300 backdrop-blur-md hover:bg-slate-800"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
            <div className="rounded-xl bg-black/75 px-2 py-0.5 text-center font-mono text-[10px] font-bold text-slate-300 backdrop-blur-md">
              {zoom.toFixed(1)}x
            </div>
          </div>

          {/* Pannable (Mouse + Touch) & Wheel-Zoomable Coimbatore Map Stage with Optional 3D Relief */}
          <div
            onPointerDown={(e) => {
              dragRef.current = {
                active: true,
                moved: false,
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const rawDx = e.clientX - dragRef.current.startX;
              const rawDy = e.clientY - dragRef.current.startY;
              if (Math.hypot(rawDx, rawDy) > 4) {
                dragRef.current.moved = true;
              }
              const dx = (rawDx / Math.max(window.innerWidth, 360)) * (100 / zoom);
              const dy = (rawDy / Math.max(window.innerHeight, 360)) * (100 / zoom);
              setPan({
                x: Math.max(-48, Math.min(48, dragRef.current.origX + dx)),
                y: Math.max(-48, Math.min(48, dragRef.current.origY + dy)),
              });
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
            }}
            onClick={() => {
              if (!dragRef.current.moved) {
                setSelectedPlaceId(null);
                setSelectedUserId(null);
              }
              dragRef.current.moved = false;
            }}
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.25 : -0.25;
              setZoom((z) => Math.max(0.85, Math.min(5.5, Number((z + delta).toFixed(2)))));
            }}
            style={{ perspective: is3DRelief ? '1150px' : 'none' }}
            className="flex h-full w-full cursor-grab touch-none items-center justify-center overflow-hidden active:cursor-grabbing"
          >
            <div
              style={{
                aspectRatio: `${SVG_WIDTH} / ${SVG_HEIGHT}`,
                transform: is3DRelief
                  ? `rotateX(34deg) scale(${(zoom * 1.08).toFixed(2)}) translate(${pan.x}%, ${pan.y}%)`
                  : `scale(${zoom}) translate(${pan.x}%, ${pan.y}%)`,
                transformOrigin: 'center center',
                transformStyle: is3DRelief ? 'preserve-3d' : 'flat',
                transition: dragRef.current.active ? 'none' : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative w-full max-w-[1200px] select-none"
            >
              {/* CRYSTAL-CLEAR COIMBATORE 50 KM VECTOR MAP */}
              <svg viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} className="pointer-events-none h-full w-full">
                <defs>
                  <radialGradient id="cbeBg" cx="50%" cy="50%" r="60%">
                    <stop offset="0%" stopColor="rgba(30, 58, 138, 0.28)" />
                    <stop offset="52%" stopColor="rgba(15, 23, 42, 0.94)" />
                    <stop offset="100%" stopColor="rgba(5, 8, 20, 1)" />
                  </radialGradient>
                  <radialGradient id="rathinamGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(236, 72, 153, 0.38)" />
                    <stop offset="60%" stopColor="rgba(56, 189, 248, 0.14)" />
                    <stop offset="100%" stopColor="rgba(56, 189, 248, 0)" />
                  </radialGradient>
                  <linearGradient id="radarSweepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgba(34, 211, 238, 0.28)" />
                    <stop offset="70%" stopColor="rgba(139, 92, 246, 0.08)" />
                    <stop offset="100%" stopColor="rgba(34, 211, 238, 0)" />
                  </linearGradient>
                </defs>

                <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill="url(#cbeBg)" />

                {/* 10 km Grid */}
                {Array.from({ length: 17 }).map((_, i) => {
                  const pos = CENTER_X + (i - 8) * 10 * UNITS_PER_KM;
                  return (
                    <line
                      key={`gx-${i}`}
                      x1={pos}
                      y1={0}
                      x2={pos}
                      y2={SVG_HEIGHT}
                      stroke="rgba(148,163,184,0.06)"
                      strokeWidth="1"
                    />
                  );
                })}
                {Array.from({ length: 13 }).map((_, i) => {
                  const pos = CENTER_Y + (i - 6) * 10 * UNITS_PER_KM;
                  return (
                    <line
                      key={`gy-${i}`}
                      x1={0}
                      y1={pos}
                      x2={SVG_WIDTH}
                      y2={pos}
                      stroke="rgba(148,163,184,0.06)"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Western Ghats / Velliangiri / Nilgiri / Anaimalai Foothills */}
                <path
                  d="M0,0 L460,0 C435,90 420,165 370,250 C340,315 350,390 320,455 C295,515 265,575 310,670 C365,755 445,800 540,840 L0,840 Z"
                  fill="rgba(16, 185, 129, 0.08)"
                />
                <path d="M360,840 C470,775 680,770 840,840 Z" fill="rgba(16, 185, 129, 0.1)" />
                <ellipse cx="600" cy="378" rx="95" ry="72" fill="rgba(139, 92, 246, 0.12)" />

                <text x="165" y="135" fill="rgba(110, 231, 183, 0.48)" fontSize="10" fontWeight="700" letterSpacing="2">
                  NILGIRI FOOTHILLS
                </text>
                <text x="145" y="340" fill="rgba(110, 231, 183, 0.5)" fontSize="10" fontWeight="700" letterSpacing="1.5">
                  VELLIANGIRI • SIRUVANI HILLS
                </text>
                <text x="155" y="615" fill="rgba(167, 243, 208, 0.45)" fontSize="10" fontWeight="700" letterSpacing="1.5">
                  KERALA (PALAKKAD GAP)
                </text>
                <text x="490" y="818" fill="rgba(110, 231, 183, 0.45)" fontSize="10" fontWeight="700" letterSpacing="1.5">
                  ANAIMALAI HILLS • VALPARAI ROUTE
                </text>

                {/* TN–Kerala State Border */}
                <polyline
                  points={riverAndBorderPaths.keralaBorder}
                  fill="none"
                  stroke="rgba(251, 113, 133, 0.45)"
                  strokeWidth="2"
                  strokeDasharray="8 6"
                />

                {/* Rivers & Lakes */}
                <polyline
                  points={riverAndBorderPaths.noyyalRiver}
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.5)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <polyline
                  points={riverAndBorderPaths.bhavaniRiver}
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.45)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                {[
                  { name: 'Kurichi Tank', lat: 10.976, lng: 76.968, r: 7 },
                  { name: 'Valankulam', lat: 10.994, lng: 76.965, r: 6 },
                  { name: 'Singanallur Lake', lat: 10.992, lng: 77.022, r: 6 },
                  { name: 'Aliyar Reservoir', lat: 10.489, lng: 76.972, r: 11 },
                ].map((lake) => {
                  const lp = projectLatLng(lake.lat, lake.lng);
                  return (
                    <g key={lake.name}>
                      <ellipse
                        cx={lp.svgX}
                        cy={lp.svgY}
                        rx={lake.r * 1.4}
                        ry={lake.r * 0.8}
                        fill="rgba(56, 189, 248, 0.36)"
                        stroke="rgba(125, 211, 252, 0.7)"
                        strokeWidth="1"
                      />
                      {zoom >= 1.5 && (
                        <text
                          x={lp.svgX + 10}
                          y={lp.svgY + 3}
                          fill="rgba(125, 211, 252, 0.85)"
                          fontSize={8 / Math.max(1, zoom * 0.65)}
                          fontWeight="600"
                        >
                          {lake.name}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Concentric 5 / 10 / 25 / 50 km Rings */}
                {showRings &&
                  RADIUS_RINGS.map((ring) => {
                    const r = ring.km * UNITS_PER_KM;
                    const labelX = CENTER_X + r * 0.707;
                    const labelY = CENTER_Y + r * 0.707;
                    return (
                      <g key={ring.km}>
                        <circle
                          cx={CENTER_X}
                          cy={CENTER_Y}
                          r={r}
                          fill="none"
                          stroke={ring.color}
                          strokeWidth={ring.km === 50 ? 2 : 1.2}
                          strokeDasharray={ring.dash}
                        />
                        <rect
                          x={labelX - 30}
                          y={labelY - 8}
                          width={ring.km === 50 ? 74 : 46}
                          height={15}
                          rx={7}
                          fill="rgba(5, 8, 20, 0.9)"
                          stroke={ring.color}
                          strokeWidth="0.9"
                        />
                        <text
                          x={labelX + (ring.km === 50 ? 7 : -7)}
                          y={labelY + 3}
                          textAnchor="middle"
                          fill="#e2e8f0"
                          fontSize="8.5"
                          fontWeight="700"
                        >
                          {ring.label}
                        </text>
                      </g>
                    );
                  })}

                {/* Roads & Highways */}
                {showHighways &&
                  highwayPaths.map((road) => {
                    const badgeProj = projectLatLng(road.badgeLat, road.badgeLng);
                    return (
                      <g key={road.id}>
                        <polyline
                          points={road.points}
                          fill="none"
                          stroke={road.color}
                          strokeOpacity="0.22"
                          strokeWidth={road.width * 2.4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <polyline
                          points={road.points}
                          fill="none"
                          stroke={road.color}
                          strokeOpacity="0.88"
                          strokeWidth={road.width}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {zoom < 2.4 && (
                          <text
                            x={badgeProj.svgX}
                            y={badgeProj.svgY}
                            textAnchor="middle"
                            fill={road.color}
                            fontSize="8.2"
                            fontWeight="800"
                            opacity="0.9"
                          >
                            {road.label}
                          </text>
                        )}
                      </g>
                    );
                  })}

                {/* Animated Campus Radar Sweep & Active Radius Fence */}
                <g
                  className="animate-radar-sweep"
                  style={{ transformOrigin: `${CENTER_X}px ${CENTER_Y}px` }}
                >
                  <path
                    d={`M ${CENTER_X} ${CENTER_Y} L ${CENTER_X + radiusKm * UNITS_PER_KM} ${CENTER_Y} A ${
                      radiusKm * UNITS_PER_KM
                    } ${radiusKm * UNITS_PER_KM} 0 0 1 ${
                      CENTER_X + radiusKm * UNITS_PER_KM * Math.cos(Math.PI / 4)
                    } ${CENTER_Y + radiusKm * UNITS_PER_KM * Math.sin(Math.PI / 4)} Z`}
                    fill="url(#radarSweepGrad)"
                  />
                  <line
                    x1={CENTER_X}
                    y1={CENTER_Y}
                    x2={CENTER_X + radiusKm * UNITS_PER_KM}
                    y2={CENTER_Y}
                    stroke="rgba(34, 211, 238, 0.55)"
                    strokeWidth="1.5"
                  />
                </g>
                <circle
                  cx={CENTER_X}
                  cy={CENTER_Y}
                  r={radiusKm * UNITS_PER_KM}
                  fill="none"
                  stroke="rgba(34, 211, 238, 0.45)"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />

                {/* Rathinam Center Glow */}
                <circle cx={CENTER_X} cy={CENTER_Y} r="44" fill="url(#rathinamGlow)" />
                <circle
                  cx={CENTER_X}
                  cy={CENTER_Y}
                  r="14"
                  fill="none"
                  stroke="#f472b6"
                  strokeWidth="2"
                  strokeDasharray="3 2"
                />
              </svg>

              {/* Interactive Landmark Pins (Libraries, Education, Shops, Medical, Transit, Towns) */}
              {showPlaces &&
                projectedPlaces.map((place) => {
                  const isAnchor = place.category === 'anchor';
                  const isSelected = selectedPlaceId === place.id;
                  const showFullLabel =
                    isAnchor || isSelected || isFilteredCategory || zoom >= place.minZoomForLabel;

                  if (!showFullLabel) {
                    return (
                      <button
                        key={place.id}
                        title={`${place.name} (${place.distanceKm.toFixed(1)} km)`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPlaceId(place.id);
                          setSelectedUserId(null);
                          flyToLatLng(place.lat, place.lng, 2.2);
                        }}
                        style={{
                          left: `${place.xPct}%`,
                          top: `${place.yPct}%`,
                          transform: is3DRelief
                            ? `translate(-50%, -65%) rotateX(-34deg) translateZ(8px) scale(${1 / zoom})`
                            : `translate(-50%, -50%) scale(${1 / zoom})`,
                        }}
                        className="absolute z-10 h-2.5 w-2.5 rounded-full border border-white/60 bg-cyan-400/90 shadow-md transition hover:z-30 hover:scale-150"
                      />
                    );
                  }

                  const isPulsingCampus = isAnchor || place.category === 'education';
                  const isHovered = hoveredPlaceId === place.id;

                  return (
                    <button
                      key={place.id}
                      type="button"
                      onMouseEnter={() => setHoveredPlaceId(place.id)}
                      onMouseLeave={() => setHoveredPlaceId(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPlaceId(place.id);
                        setSelectedUserId(null);
                      }}
                      style={{
                        left: `${place.xPct}%`,
                        top: `${place.yPct}%`,
                        transform: is3DRelief
                          ? `translate(-50%, -85%) rotateX(-34deg) translateZ(${isAnchor ? 24 : 12}px) scale(${1 / zoom})`
                          : `translate(-50%, -50%) scale(${1 / zoom})`,
                      }}
                      className={`absolute flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 transition ${
                        isAnchor
                          ? 'ig-btn-gradient z-30 border-2 border-white px-3 py-1 text-[11px] font-extrabold text-white shadow-2xl'
                          : isSelected
                          ? 'z-30 border border-cyan-300 bg-slate-950/95 text-[10px] font-bold text-white shadow-xl ring-2 ring-cyan-400/50'
                          : 'z-10 border border-white/15 bg-slate-950/85 text-[10px] font-semibold text-slate-200 hover:z-20 hover:border-fuchsia-400/60 hover:text-white'
                      }`}
                    >
                      {isPulsingCampus && (
                        <span
                          aria-hidden="true"
                          className="animate-beacon-ring pointer-events-none absolute -inset-1 rounded-full border border-cyan-400/65"
                        />
                      )}
                      {getPlaceBadgeIcon(place.category)}
                      <span>{place.shortLabel}</span>
                      {!isAnchor && (
                        <span className="text-[9px] font-bold text-cyan-300">{place.distanceKm.toFixed(0)}km</span>
                      )}
                      {isHovered && !isSelected && (
                        <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-lg border border-cyan-400/35 bg-slate-950/95 px-2 py-0.5 text-[9px] text-cyan-200 shadow-lg">
                          {place.routeHighway} • Tap for info
                        </span>
                      )}
                    </button>
                  );
                })}

              {/* Live Student Pins across Coimbatore 50 km */}
              {showStudents &&
                visibleStudents.map((item) => {
                  const isMe = item.user.id === currentUser.id;
                  const isFriend = friendIds.includes(item.user.id);
                  const isSelected = selectedUserId === item.user.id;
                  const showNamePill = isSelected || zoom >= 1.75;

                  return (
                    <button
                      key={item.user.id}
                      title={`${item.user.fullName} • ${item.cbe.areaLabel} (${item.distanceKm.toFixed(1)} km)`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedUserId(item.user.id);
                        setSelectedPlaceId(null);
                      }}
                      style={{
                        left: `${item.xPct}%`,
                        top: `${item.yPct}%`,
                        transform: is3DRelief
                          ? `translate(-50%, -90%) rotateX(-34deg) translateZ(18px) scale(${1 / zoom})`
                          : `translate(-50%, -50%) scale(${1 / zoom})`,
                      }}
                      className={`group absolute flex flex-col items-center transition ${
                        isSelected ? 'z-40 scale-110' : 'z-20 hover:z-30 hover:scale-110'
                      }`}
                    >
                      {showNamePill && (
                        <span className="mb-0.5 whitespace-nowrap rounded-full border border-white/25 bg-slate-950/95 px-2 py-0.5 text-[9.5px] font-bold text-white shadow-lg">
                          {isMe ? 'You (Rathinam)' : item.user.fullName.split(' ')[0]} • {item.distanceKm.toFixed(1)} km
                        </span>
                      )}
                      <div
                        className={`h-8 w-8 rounded-full p-[2px] shadow-2xl ${
                          isMe
                            ? 'bg-gradient-to-tr from-cyan-400 to-emerald-400'
                            : isFriend
                            ? 'ig-story-ring'
                            : 'bg-gradient-to-tr from-violet-400 to-fuchsia-500'
                        } ${isSelected ? 'ring-2 ring-white' : ''}`}
                      >
                        <SmartImage
                          src={item.user.avatarUrl}
                          alt={item.user.fullName}
                          className="h-full w-full rounded-full object-cover ring-2 ring-[#070a14]"
                        />
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Floating Detail Card: Selected Place */}
          {selectedPlace && selectedPlaceProj && !selectedStudent && (
            <motion.div
              key={selectedPlace.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-3d absolute bottom-3 right-3 z-30 w-[calc(100%-1.5rem)] max-w-xs rounded-3xl p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                    {selectedPlace.category === 'anchor'
                      ? '0 km Campus Center'
                      : `${selectedPlace.category} • ${selectedPlaceProj.distanceKm.toFixed(1)} km ${getCompassBearing(
                          selectedPlaceProj.dxKm,
                          selectedPlaceProj.dyKm
                        )}`}
                  </span>
                  <h4 className="mt-1.5 font-display text-sm font-bold text-white">{selectedPlace.name}</h4>
                  <p className="text-[11px] font-medium text-amber-300">{selectedPlace.routeHighway}</p>
                  <p className="text-[10px] text-emerald-300">{selectedPlace.hoursOrInfo}</p>
                </div>
                <button
                  onClick={() => setSelectedPlaceId(null)}
                  className="rounded-full bg-white/10 p-1 text-slate-300 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-300">{selectedPlace.description}</p>

              <div className="mt-2 flex flex-wrap gap-1">
                {selectedPlace.highlights.map((tag) => (
                  <span key={tag} className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-medium text-cyan-200">
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-2.5 rounded-xl bg-white/[0.04] px-2.5 py-1.5 text-[10px] text-slate-300">
                GPS: <span className="font-mono text-white">{selectedPlace.lat.toFixed(4)}° N, {selectedPlace.lng.toFixed(4)}° E</span>
              </div>

              <div className="mt-2.5 flex gap-2">
                <a
                  href={googleMapsPlaceUrl(selectedPlace.mapsQuery)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 py-2 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Google Maps
                </a>
                {selectedPlace.category !== 'anchor' && (
                  <a
                    href={googleMapsDirectionsUrl(selectedPlace.lat, selectedPlace.lng)}
                    target="_blank"
                    rel="noreferrer"
                    className="ig-btn-gradient flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold text-white"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Directions
                  </a>
                )}
              </div>
            </motion.div>
          )}

          {/* Floating Detail Card: Selected Student */}
          {selectedStudent && (
            <motion.div
              key={selectedStudent.user.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-3d absolute bottom-3 right-3 z-30 w-[calc(100%-1.5rem)] max-w-xs rounded-3xl p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="ig-story-ring rounded-full p-[2px]">
                    <SmartImage
                      src={selectedStudent.user.avatarUrl}
                      alt={selectedStudent.user.fullName}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1">
                      <h4 className="font-display text-sm font-bold text-white">{selectedStudent.user.fullName}</h4>
                      {selectedStudent.user.verified && <BadgeCheck className="h-3.5 w-3.5 text-cyan-400" />}
                    </div>
                    <p className="text-[11px] text-cyan-300">
                      {selectedStudent.user.department} • {selectedStudent.distanceKm.toFixed(1)} km {selectedStudent.bearing}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedUserId(null)}
                  className="rounded-full bg-white/10 p-1 text-slate-300 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2.5 space-y-1.5 rounded-2xl bg-white/[0.04] p-2.5 text-xs">
                <p className="flex items-center gap-1.5 font-medium text-white">
                  <MapPin className="h-3.5 w-3.5 text-fuchsia-400" />
                  {selectedStudent.cbe.zoneLabel}
                </p>
                <p className="text-[11px] text-slate-300">
                  Mood: {selectedStudent.presence.moodStatus} • {selectedStudent.presence.expiresAtLabel}
                </p>
                <div className="flex flex-wrap gap-3 pt-0.5">
                  <a
                    href={googleMapsPlaceUrl(selectedStudent.cbe.mapsQuery)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" /> Google Maps
                  </a>
                  <a
                    href={googleMapsDirectionsUrl(selectedStudent.cbe.lat, selectedStudent.cbe.lng)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:underline"
                  >
                    <Navigation className="h-3 w-3" /> Route from Rathinam
                  </a>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {selectedStudent.user.skills.slice(0, 4).map((sk) => (
                  <span key={sk} className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-medium text-cyan-200">
                    {sk}
                  </span>
                ))}
              </div>

              {selectedStudent.user.id !== currentUser.id && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    onClick={() => sendMeetupWave(selectedStudent.user.id)}
                    className="ig-btn-gradient flex flex-1 items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold text-white"
                  >
                    <Hand className="h-3.5 w-3.5" /> Wave 👋
                  </button>
                  <button
                    onClick={() => openDirectChatWithUser(selectedStudent.user.id)}
                    className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Chat
                  </button>
                  <button
                    onClick={() => toggleFriendUser(selectedStudent.user.id)}
                    title="Close Friend"
                    className={`rounded-xl px-2.5 py-2 text-xs font-semibold ${
                      friendIds.includes(selectedStudent.user.id)
                        ? 'bg-amber-500/25 text-amber-300'
                        : 'border border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    <HeartHandshake className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => toggleConnectUser(selectedStudent.user.id)}
                    title="Connect"
                    className={`rounded-xl px-2.5 py-2 text-xs font-semibold ${
                      connectedUserIds.includes(selectedStudent.user.id)
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'border border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    {connectedUserIds.includes(selectedStudent.user.id) ? (
                      <UserCheck className="h-4 w-4" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* Legend Pill */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-2.5 rounded-full border border-white/10 bg-black/75 px-3.5 py-1.5 text-[10px] text-slate-300 backdrop-blur-md md:flex">
            <Users className="h-3 w-3 text-fuchsia-400" />
            <span>Rathinam Clg • Roads, Libraries, Education & Shops • 50 km Radius</span>
          </div>
        </div>
      </div>
    </div>
  );
};
