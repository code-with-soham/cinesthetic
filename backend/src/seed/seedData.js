import { User } from "../modules/auth/user.model.js";
import { hashPassword } from "../modules/auth/auth.service.js";
import { Venue } from "../modules/event/models/venue.js";
import { Event } from "../modules/event/models/eventModel.js";
import Hall from "../modules/hall/hall.model.js";
import Show from "../modules/event/models/show.js";
import Seat from "../modules/inventory/seat.model.js";
import ShowInventory from "../modules/inventory/showInventory.model.js";
import { Review } from "../modules/review/review.model.js";
import { Booking } from "../modules/booking/booking.model.js";
import { Payment } from "../modules/payment/payment.model.js";

function parseDurationMinutes(str) {
  const hrsMatch = String(str || "").match(/(\d+)\s*h/i);
  const minsMatch = String(str || "").match(/(\d+)\s*m/i);
  const hrs = hrsMatch ? Number(hrsMatch[1]) : 0;
  const mins = minsMatch ? Number(minsMatch[1]) : 0;
  return hrs * 60 + mins || 140;
}

const SEED_EVENTS = [
  {
    title: "DUNE: PART TWO",
    category: "movies",
    dateLocation: "2024-03-01",
    city: "Maharashtra",
    duration: 166,
    runtimeMinutes: 166,
    language: "English",
    languages: ["English", "Spanish", "French", "Hindi"],
    organizer: "Legendary Pictures",
    hostname: "INOX Luxe & Laser IMAX",
    description:
      "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the universe, he endeavors to prevent a terrible future only he can foresee.",
    tagline: "Long Live The Fighters",
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/en/5/52/Dune_Part_Two_poster.jpg",
    backdropUrl:
      "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://upload.wikimedia.org/wikipedia/en/5/52/Dune_Part_Two_poster.jpg",
    ],
    trailerUrl: "https://www.youtube.com/watch?v=Way9Dexny3w",
    imdbUrl: "https://www.imdb.com/title/tt15239678/",
    imdbId: "tt15239678",
    externalRating: 8.5,
    externalVoteCount: 540000,
    genres: ["Sci-Fi", "Adventure", "Action", "Drama"],
    formats: ["IMAX 3D", "4DX", "Dolby Atmos", "70MM"],
    certification: "PG-13",
    releaseDate: "2024-03-01",
    releaseYear: 2024,
    director: "Denis Villeneuve",
    cast: [
      {
        name: "Timothée Chalamet",
        role: "Paul Atreides",
        avatar:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Zendaya",
        role: "Chani",
        avatar:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Rebecca Ferguson",
        role: "Lady Jessica",
        avatar:
          "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Javier Bardem",
        role: "Stilgar",
        avatar:
          "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "All ages",
    featured: true,
    comingSoon: false,
    basePrice: 350,
  },
  {
    title: "OPPENHEIMER",
    category: "movies",
    dateLocation: "2023-07-21",
    city: "Delhi NCR",
    duration: 180,
    runtimeMinutes: 180,
    language: "English",
    languages: ["English", "German"],
    organizer: "Syncopy",
    hostname: "PVR Director's Cut & VIP Lounge",
    description:
      "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb during World War II.",
    tagline: "Stand in awe of the mind that changed history",
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/en/8/8e/Oppenheimer_%28film%29_poster.jpg",
    backdropUrl:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://upload.wikimedia.org/wikipedia/en/8/8e/Oppenheimer_%28film%29_poster.jpg",
    ],
    trailerUrl: "https://www.youtube.com/watch?v=uYPbbksJxIg",
    imdbUrl: "https://www.imdb.com/title/tt15398776/",
    imdbId: "tt15398776",
    externalRating: 8.9,
    externalVoteCount: 780000,
    genres: ["Biography", "Drama", "History"],
    formats: ["IMAX 70MM", "Dolby Vision", "2D"],
    certification: "R",
    releaseDate: "2023-07-21",
    releaseYear: 2023,
    director: "Christopher Nolan",
    cast: [
      {
        name: "Cillian Murphy",
        role: "J. Robert Oppenheimer",
        avatar:
          "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Emily Blunt",
        role: "Katherine Oppenheimer",
        avatar:
          "https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Matt Damon",
        role: "Leslie Groves",
        avatar:
          "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Robert Downey Jr.",
        role: "Lewis Strauss",
        avatar:
          "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "18+",
    featured: true,
    comingSoon: false,
    basePrice: 480,
  },
  {
    title: "INTERSTELLAR",
    category: "movies",
    dateLocation: "2014-11-07",
    city: "Maharashtra",
    duration: 169,
    runtimeMinutes: 169,
    language: "English",
    languages: ["English"],
    organizer: "Paramount Pictures",
    hostname: "INOX Luxe & Laser IMAX",
    description:
      "When Earth becomes uninhabitable in the future, a farmer and ex-NASA pilot, Joseph Cooper, is tasked to pilot a spacecraft, along with a team of researchers, to find a new planet for humans.",
    tagline: "Mankind was born on Earth. It was never meant to die here.",
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg",
    backdropUrl:
      "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg",
    ],
    trailerUrl: "https://www.youtube.com/watch?v=zSWdZVtXT7E",
    imdbUrl: "https://www.imdb.com/title/tt0816692/",
    imdbId: "tt0816692",
    externalRating: 8.7,
    externalVoteCount: 2150000,
    genres: ["Sci-Fi", "Mystery", "Adventure"],
    formats: ["IMAX 70MM", "Dolby Cinema", "2D"],
    certification: "PG-13",
    releaseDate: "2014-11-07",
    releaseYear: 2014,
    director: "Christopher Nolan",
    cast: [
      {
        name: "Matthew McConaughey",
        role: "Cooper",
        avatar:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Anne Hathaway",
        role: "Brand",
        avatar:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Jessica Chastain",
        role: "Murph",
        avatar:
          "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "All ages",
    featured: true,
    comingSoon: false,
    basePrice: 350,
  },
  {
    title: "CLOSET",
    category: "movies",
    dateLocation: "2020-02-05",
    city: "Karnataka",
    duration: 98,
    runtimeMinutes: 98,
    language: "Korean",
    languages: ["Korean", "English", "Hindi"],
    organizer: "Moonlight Film",
    hostname: "Cinépolis ScreenX & Atmos",
    description:
      "After the sudden tragic loss of his wife, Sang-won moves with his young daughter Ina to a remote, mysterious countryside home. When Ina abruptly vanishes into thin air behind her bedroom closet, a strange exorcist arrives revealing that 32 children have previously vanished in the same eerie manner.",
    tagline: "When the door opens, the nightmare begins",
    posterUrl:
      "https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=1000&auto=format&fit=crop",
    backdropUrl:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=1000&auto=format&fit=crop",
    ],
    trailerUrl: "https://youtu.be/p1WeKkhsYkM?si=howba8HbQ_BxoFv8",
    imdbUrl: "https://www.imdb.com/title/tt39340376/",
    imdbId: "tt39340376",
    externalRating: 8.4,
    externalVoteCount: 165000,
    genres: ["Horror", "Mystery", "Thriller", "Supernatural"],
    formats: ["IMAX", "Dolby Atmos", "4DX", "2D"],
    certification: "UA 16+",
    releaseDate: "2020-02-05",
    releaseYear: 2020,
    director: "Kim Kwang-bin",
    cast: [
      {
        name: "Ha Jung-woo",
        role: "Sang-won (Father)",
        avatar:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Kim Nam-gil",
        role: "Kyung-hoon (Exorcist)",
        avatar:
          "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "18+",
    featured: true,
    comingSoon: false,
    basePrice: 280,
  },
  {
    title: "THE DARK KNIGHT",
    category: "movies",
    dateLocation: "2008-07-18",
    city: "Maharashtra",
    duration: 152,
    runtimeMinutes: 152,
    language: "English",
    languages: ["English"],
    organizer: "Warner Bros.",
    hostname: "INOX Luxe & Laser IMAX",
    description:
      "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.",
    tagline: "Why So Serious?",
    posterUrl: "https://upload.wikimedia.org/wikipedia/en/8/8a/Dark_Knight.jpg",
    backdropUrl:
      "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?q=80&w=1920&auto=format&fit=crop",
    image: ["https://upload.wikimedia.org/wikipedia/en/8/8a/Dark_Knight.jpg"],
    trailerUrl: "https://www.youtube.com/watch?v=EXeTwQWrcwY",
    externalRating: 9.0,
    externalVoteCount: 2950000,
    genres: ["Action", "Crime", "Drama"],
    formats: ["IMAX 70MM", "Dolby Atmos"],
    certification: "PG-13",
    releaseDate: "2008-07-18",
    releaseYear: 2008,
    director: "Christopher Nolan",
    cast: [
      {
        name: "Christian Bale",
        role: "Bruce Wayne / Batman",
        avatar:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Heath Ledger",
        role: "Joker",
        avatar:
          "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "All ages",
    featured: false,
    comingSoon: false,
    basePrice: 320,
  },
  {
    title: "THE BATMAN",
    category: "movies",
    dateLocation: "2022-03-04",
    city: "Delhi NCR",
    duration: 176,
    runtimeMinutes: 176,
    language: "English",
    languages: ["English"],
    organizer: "DC Studios",
    hostname: "PVR Director's Cut & VIP Lounge",
    description:
      "When a sadistic serial killer begins murdering key political figures in Gotham, Batman is forced to investigate the city's hidden corruption and question his family's involvement.",
    tagline: "Unmask the truth in high definition",
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/en/a/a2/The_Batman_%28film%29_poster.jpg",
    backdropUrl:
      "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=1000&auto=format&fit=crop",
    image: [
      "https://upload.wikimedia.org/wikipedia/en/a/a2/The_Batman_%28film%29_poster.jpg",
    ],
    trailerUrl: "https://www.youtube.com/watch?v=mqqft2x_Aa4",
    externalRating: 7.8,
    externalVoteCount: 790000,
    genres: ["Crime", "Mystery", "Action"],
    formats: ["IMAX 3D", "Dolby Atmos", "4DX"],
    certification: "PG-13",
    releaseDate: "2022-03-04",
    releaseYear: 2022,
    director: "Matt Reeves",
    cast: [
      {
        name: "Robert Pattinson",
        role: "Bruce Wayne / Batman",
        avatar:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Zoë Kravitz",
        role: "Selina Kyle / Catwoman",
        avatar:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "All ages",
    featured: false,
    comingSoon: false,
    basePrice: 360,
  },
  {
    title: "PARASITE",
    category: "movies",
    dateLocation: "2019-10-11",
    city: "Karnataka",
    duration: 132,
    runtimeMinutes: 132,
    language: "Korean",
    languages: ["Korean", "English Subtitles"],
    organizer: "Barunson E&A",
    hostname: "Cinépolis ScreenX & Atmos",
    description:
      "Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan.",
    tagline: "Act like you own the place",
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/en/5/53/Parasite_%282019_film%29_poster.jpg",
    backdropUrl:
      "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://upload.wikimedia.org/wikipedia/en/5/53/Parasite_%282019_film%29_poster.jpg",
    ],
    trailerUrl: "https://www.youtube.com/watch?v=5xH0HfJHsaY",
    externalRating: 8.5,
    externalVoteCount: 950000,
    genres: ["Thriller", "Drama", "Comedy"],
    formats: ["Dolby Cinema", "2D"],
    certification: "R",
    releaseDate: "2019-10-11",
    releaseYear: 2019,
    director: "Bong Joon Ho",
    cast: [
      {
        name: "Song Kang-ho",
        role: "Kim Ki-taek",
        avatar:
          "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "18+",
    featured: false,
    comingSoon: false,
    basePrice: 280,
  },
  {
    title: "SPIDER-MAN: ACROSS THE SPIDER-VERSE",
    category: "movies",
    dateLocation: "2023-06-02",
    city: "Maharashtra",
    duration: 140,
    runtimeMinutes: 140,
    language: "English",
    languages: ["English"],
    organizer: "Sony Pictures",
    hostname: "INOX Luxe & Laser IMAX",
    description:
      "Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People charged with protecting its very existence.",
    tagline: "It's how you wear the mask",
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/en/b/b4/Spider-Man-_Across_the_Spider-Verse_poster.png",
    backdropUrl:
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=1000&auto=format&fit=crop",
    image: [
      "https://upload.wikimedia.org/wikipedia/en/b/b4/Spider-Man-_Across_the_Spider-Verse_poster.png",
    ],
    trailerUrl: "https://www.youtube.com/watch?v=cqGjhVJWtEg",
    externalRating: 8.6,
    externalVoteCount: 380000,
    genres: ["Animation", "Action", "Adventure", "Sci-Fi"],
    formats: ["IMAX 3D", "4DX", "Dolby Cinema"],
    certification: "PG",
    releaseDate: "2023-06-02",
    releaseYear: 2023,
    director: "Joaquim Dos Santos, Kemp Powers, Justin K. Thompson",
    cast: [
      {
        name: "Shameik Moore",
        role: "Miles Morales",
        avatar:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Hailee Steinfeld",
        role: "Gwen Stacy",
        avatar:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "All ages",
    featured: false,
    comingSoon: false,
    basePrice: 340,
  },
  {
    title: "AVATAR: THE WAY OF WATER",
    category: "movies",
    dateLocation: "2022-12-16",
    city: "Delhi NCR",
    duration: 192,
    runtimeMinutes: 192,
    language: "English",
    languages: ["English"],
    organizer: "20th Century Studios",
    hostname: "PVR Director's Cut & VIP Lounge",
    description:
      "Jake Sully lives with his newfound family formed on the extrasolar moon Pandora. Once a familiar threat returns to finish what was previously started, Jake must work with Neytiri and the army of the Na'vi race to protect their home.",
    tagline: "Return to Pandora",
    posterUrl:
      "https://upload.wikimedia.org/wikipedia/en/7/7a/Avatar_The_Way_of_Water_poster.jpg",
    backdropUrl:
      "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://upload.wikimedia.org/wikipedia/en/7/7a/Avatar_The_Way_of_Water_poster.jpg",
    ],
    trailerUrl: "https://www.youtube.com/watch?v=d9MyW72ELq0",
    externalRating: 7.6,
    externalVoteCount: 520000,
    genres: ["Sci-Fi", "Adventure", "Action"],
    formats: ["IMAX 3D", "HFR 3D", "Dolby Cinema", "4DX"],
    certification: "PG-13",
    releaseDate: "2022-12-16",
    releaseYear: 2022,
    director: "James Cameron",
    cast: [
      {
        name: "Sam Worthington",
        role: "Jake Sully",
        avatar:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop",
      },
      {
        name: "Zoe Saldana",
        role: "Neytiri",
        avatar:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop",
      },
    ],
    status: "active",
    ageRestriction: "All ages",
    featured: false,
    comingSoon: false,
    basePrice: 400,
  },
  // Live Events
  {
    title: "COLDPLAY: MUSIC OF THE SPHERES",
    category: "concerts",
    dateLocation: "Saturday, 24 Oct 2026 | 07:30 PM",
    city: "Maharashtra",
    duration: 180,
    language: "English",
    organizer: "Live Nation Entertainment",
    hostname: "D.Y. Patil Sports Stadium, Navi Mumbai",
    description:
      "Experience the world-renowned Music of the Spheres World Tour featuring kinetic dancefloors, sustainable fireworks, LED wristbands, and timeless anthems live.",
    posterUrl:
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=1000&auto=format&fit=crop",
    backdropUrl:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=1000&auto=format&fit=crop",
    ],
    director: "Coldplay",
    status: "active",
    ageRestriction: "All ages",
    featured: true,
    basePrice: 2499,
  },
  {
    title: "HANS ZIMMER LIVE IN CONCERT",
    category: "concerts",
    dateLocation: "Thursday, 12 Nov 2026 | 08:00 PM",
    city: "Delhi NCR",
    duration: 150,
    language: "Instrumental / English",
    organizer: "Sony Music Masterworks",
    hostname: "Jawaharlal Nehru Stadium, New Delhi",
    description:
      "A grand symphony performance featuring iconic scores from Dune, Inception, Gladiator, The Dark Knight, and Interstellar performed live with a 60-piece orchestra.",
    posterUrl:
      "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?q=80&w=1000&auto=format&fit=crop",
    backdropUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?q=80&w=1000&auto=format&fit=crop",
    ],
    director: "Hans Zimmer Orchestra",
    status: "active",
    ageRestriction: "All ages",
    featured: true,
    basePrice: 1999,
  },
  {
    title: "RICKY GERVAIS: ARMAGEDDON",
    category: "comedy",
    dateLocation: "Friday, 05 Dec 2026 | 09:00 PM",
    city: "Maharashtra",
    duration: 95,
    language: "English",
    organizer: "Comedy Central Presents",
    hostname: "Shanmukhananda Hall, Mumbai",
    description:
      "The BAFTA and Golden Globe winner returns with his sharpest, most controversial brand new stand-up special exploring humanity, social media, and existentialism.",
    posterUrl:
      "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=1000&auto=format&fit=crop",
    backdropUrl:
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=1000&auto=format&fit=crop",
    ],
    director: "Ricky Gervais",
    status: "active",
    ageRestriction: "18+",
    featured: false,
    basePrice: 999,
  },
  {
    title: "CIRQUE DU SOLEIL: LUZIA",
    category: "experiences",
    dateLocation: "Thursday, 15 Oct 2026 | 07:00 PM",
    city: "Karnataka",
    duration: 130,
    language: "Visual / Non-verbal",
    organizer: "Cirque du Soleil Entertainment Group",
    hostname: "Palace Grounds, Bengaluru",
    description:
      "A poetic and acrobatic journey through an imaginary Mexico, featuring breathtaking water curtain mechanics, aerial silk acrobatics, and surreal storytelling.",
    posterUrl:
      "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?q=80&w=1000&auto=format&fit=crop",
    backdropUrl:
      "https://images.unsplash.com/photo-1469488865564-c2de10f69f96?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?q=80&w=1000&auto=format&fit=crop",
    ],
    director: "Cirque du Soleil Troupe",
    status: "active",
    ageRestriction: "All ages",
    featured: false,
    basePrice: 1499,
  },
  {
    title: "SUNDANCE INDIE FILM LAB & MASTERCLASS",
    category: "workshops",
    dateLocation: "Monday, 02 Nov 2026 | 10:00 AM",
    city: "Maharashtra",
    duration: 240,
    language: "English",
    organizer: "Indie Film Collective",
    hostname: "NMACC Cultural Pavilion, BKC, Mumbai",
    description:
      "An intensive 2-day hands-on masterclass covering indie film financing, color grading, scriptwriting, and direct Q&A with Oscar-winning producers.",
    posterUrl:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1000&auto=format&fit=crop",
    backdropUrl:
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?q=80&w=1920&auto=format&fit=crop",
    image: [
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1000&auto=format&fit=crop",
    ],
    director: "A24 & Independent Directors Guild",
    status: "active",
    ageRestriction: "18+",
    featured: false,
    basePrice: 1299,
  },
];

async function createHallSeats(hall) {
  const existing = await Seat.find({ hallId: hall._id }).lean();
  if (existing.length > 0) return existing;

  const docs = [];
  for (let r = 0; r < hall.totalRows; r++) {
    const rowLabel = String.fromCharCode(65 + r);
    const seatType = r >= hall.totalRows - 2 ? "PREMIUM" : "REGULAR";
    for (let s = 1; s <= hall.seatsPerRow; s++) {
      docs.push({
        hallId: hall._id,
        rowLabel,
        seatNumber: s,
        seatType,
      });
    }
  }
  return Seat.insertMany(docs);
}

export async function seedDatabaseIfEmpty() {
  let users = await User.find({}).lean();
  if (users.length === 0) {
    await User.insertMany([
      {
        fullName: "System Administrator",
        email: "admin@cinestore.in",
        passwordHash: hashPassword("admin123"),
        role: "admin",
        phone: "+91 98200 00001",
      },
      {
        fullName: "Koushik Mandal",
        email: "koushik.hashcode@gmail.com",
        passwordHash: hashPassword("user123"),
        role: "user",
        phone: "+91 98300 12345",
      },
      {
        fullName: "Priya Sharma",
        email: "priya.sharma@example.in",
        passwordHash: hashPassword("user123"),
        role: "user",
        phone: "+91 98111 54321",
      },
    ]);
    users = await User.find({}).lean();
    console.log("Seeded initial CINESTHETIC users");
  }

  let venues = await Venue.find({}).lean();
  if (venues.length === 0) {
    await Venue.insertMany([
      {
        name: "INOX Luxe & Laser IMAX",
        city: "Maharashtra",
        address: "Grand Palladium Mall, 4th Floor, Lower Parel, Mumbai",
        description:
          "Laser IMAX auditoriums with recliner lounges, Dolby Atmos 7.1, and gourmet dining.",
        status: "active",
      },
      {
        name: "PVR Director's Cut & VIP Lounge",
        city: "Delhi NCR",
        address: "Ambience Mall, Nelson Mandela Marg, Vasant Kunj, New Delhi",
        description:
          "Luxury cinema lounges with Dolby Vision projection and in-seat butler service.",
        status: "active",
      },
      {
        name: "Cinépolis ScreenX & Atmos",
        city: "Karnataka",
        address: "Forum South Mall, Konanakunte, Bengaluru",
        description:
          "270-degree ScreenX panoramic auditoriums with Dolby Atmos spatial audio.",
        status: "active",
      },
      {
        name: "D.Y. Patil Sports Stadium",
        city: "Maharashtra",
        address: "Nerul, Navi Mumbai",
        description: "Open-air stadium venue for international concerts and live tours.",
        status: "active",
      },
    ]);
    venues = await Venue.find({}).lean();
    console.log("Seeded initial CINESTHETIC venues");
  }

  let halls = await Hall.find({}).lean();
  if (halls.length === 0 && venues.length > 0) {
    const hallConfigs = [
      { venueId: venues[0]._id, name: "Screen 1 (Laser IMAX)", totalRows: 8, seatsPerRow: 12 },
      { venueId: venues[0]._id, name: "Screen 3 (Dolby Prime)", totalRows: 6, seatsPerRow: 10 },
      { venueId: venues[1 % venues.length]._id, name: "Audit 1 (VIP)", totalRows: 6, seatsPerRow: 10 },
      { venueId: venues[2 % venues.length]._id, name: "Screen 2 (ScreenX)", totalRows: 8, seatsPerRow: 10 },
      { venueId: venues[3 % venues.length]._id, name: "Main Arena", totalRows: 8, seatsPerRow: 12 },
    ];
    for (const cfg of hallConfigs) {
      const created = await Hall.create({
        ...cfg,
        capacity: cfg.totalRows * cfg.seatsPerRow,
      });
      await createHallSeats(created);
    }
    halls = await Hall.find({}).lean();
    console.log("Seeded initial halls & seat maps");
  }

  let events = await Event.find({}).lean();
  if (events.length === 0) {
    await Event.insertMany(SEED_EVENTS);
    events = await Event.find({}).lean();
    console.log("Seeded initial CINESTHETIC movies & live events");
  }

  let shows = await Show.find({}).lean();
  if (shows.length === 0 && events.length > 0 && halls.length > 0) {
    const baseDate = new Date();
    baseDate.setMinutes(0, 0, 0);
    baseDate.setHours(baseDate.getHours() + 2);

    const movieEvents = events.filter((e) => e.category === "movies");
    const liveEvents = events.filter((e) => e.category !== "movies");

    const showDocs = [];
    movieEvents.forEach((ev, idx) => {
      const hall = halls[idx % 4];
      const start1 = new Date(baseDate.getTime() + idx * 3 * 60 * 60 * 1000);
      const end1 = new Date(start1.getTime() + (ev.duration || 150) * 60 * 1000);
      showDocs.push({
        eventId: ev._id,
        hallId: hall._id,
        startTime: start1,
        endTime: end1,
        price: ev.basePrice || 350,
        format: ev.formats?.[0] || "IMAX 3D",
        status: "SCHEDULED",
      });

      const hall2 = halls[(idx + 1) % 4];
      const start2 = new Date(start1.getTime() + 24 * 60 * 60 * 1000 + 30 * 60 * 1000);
      const end2 = new Date(start2.getTime() + (ev.duration || 150) * 60 * 1000);
      showDocs.push({
        eventId: ev._id,
        hallId: hall2._id,
        startTime: start2,
        endTime: end2,
        price: (ev.basePrice || 350) + 40,
        format: ev.formats?.[1] || "Dolby Atmos",
        status: "SCHEDULED",
      });
    });

    liveEvents.forEach((ev, idx) => {
      const hall = halls[4 % halls.length];
      const start = new Date(baseDate.getTime() + (idx + 5) * 24 * 60 * 60 * 1000);
      const end = new Date(start.getTime() + (ev.duration || 150) * 60 * 1000);
      showDocs.push({
        eventId: ev._id,
        hallId: hall._id,
        startTime: start,
        endTime: end,
        price: ev.basePrice || 1499,
        format: "Live Pass",
        status: "SCHEDULED",
      });
    });

    const createdShows = await Show.insertMany(showDocs);
    for (const sh of createdShows) {
      const hallSeats = await Seat.find({ hallId: sh.hallId }).lean();
      if (hallSeats.length > 0) {
        await ShowInventory.insertMany(
          hallSeats.map((seat) => ({
            showId: sh._id,
            seatId: seat._id,
            status: "AVAILABLE",
            holdUntil: null,
            version: 0,
          }))
        );
      }
    }
    shows = await Show.find({}).lean();
    console.log("Seeded initial shows & show inventory");
  }

  const reviewCount = await Review.countDocuments();
  if (reviewCount === 0 && events.length > 0 && users.length > 1) {
    const dune = events.find((e) => e.title.includes("DUNE")) || events[0];
    const opp = events.find((e) => e.title.includes("OPPENHEIMER")) || events[1] || events[0];
    const sampleUser = users.find((u) => u.role === "user") || users[0];

    await Review.insertMany([
      {
        itemId: String(dune._id),
        itemType: "movie",
        userId: String(sampleUser._id),
        authorName: sampleUser.fullName,
        rating: 5,
        comment:
          "Monumental sound design and breathtaking IMAX framing. Hans Zimmer's score vibrates through the floor.",
        helpfulCount: 14,
        helpfulByUserIds: [],
      },
      {
        itemId: String(opp._id),
        itemType: "movie",
        userId: String(sampleUser._id),
        authorName: sampleUser.fullName,
        rating: 5,
        comment:
          "Relentless pacing and an unforgettable score. Seeing it in 70MM made every close-up feel colossal.",
        helpfulCount: 9,
        helpfulByUserIds: [],
      },
    ]);
    console.log("Seeded initial community reviews");
  }

  const bookingCount = await Booking.countDocuments();
  if (bookingCount === 0 && shows.length > 0 && users.length > 1 && events.length > 0) {
    const sampleUser = users.find((u) => u.email === "koushik.hashcode@gmail.com") || users[1];
    const firstShow = shows[0];
    const firstEvent = events.find((e) => String(e._id) === String(firstShow.eventId)) || events[0];
    const sampleBooking = await Booking.create({
      userId: sampleUser._id,
      showId: firstShow._id,
      eventId: firstEvent._id,
      bookingRef: "CINE-DEMO01",
      itemType: "movie",
      eventTitle: firstEvent.title,
      eventPoster: firstEvent.posterUrl,
      venueName: firstEvent.hostname || "INOX Luxe & Laser IMAX",
      showDateLabel: "TODAY",
      showTimeLabel: "07:30 PM",
      format: firstShow.format || "IMAX 3D",
      seatLabels: ["D5", "D6"],
      subtotal: 700,
      discountAmount: 0,
      convenienceFee: 4.5,
      totalAmount: 704.5,
      status: "confirmed",
      bookedAt: new Date(),
    });
    await Payment.create({
      bookingId: sampleBooking._id,
      userId: sampleUser._id,
      amount: 704.5,
      method: "upi",
      status: "success",
      transactionReference: "TXN-SEED-0001",
      paidAt: new Date(),
    });
    console.log("Seeded initial sample booking and payment");
  }
}
