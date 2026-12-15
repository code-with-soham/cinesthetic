import { readFileSync } from "node:fs";
import { User } from "../modules/auth/user.model.js";
import { hashPassword } from "../modules/auth/auth.service.js";
import { Event } from "../modules/event/models/eventModel.js";

const listings = JSON.parse(readFileSync(new URL("./india.json", import.meta.url), "utf8"));

export async function seedDatabaseIfEmpty() {
  // Only bootstrap the local admin. Customers register with an inbox they control.
  if (!process.env.ADMIN_EMAIL && !(await User.exists({}))) {
    await User.create({
      fullName: "System Administrator",
      email: "admin@cinestore.in",
      passwordHash: hashPassword("admin123"),
      role: "admin",
    });
  }
  if (await Event.exists({})) return;
  await Event.insertMany(listings.map(item => ({
    category: "movies",
    dateLocation: item.releaseDate || "Dates to be announced",
    city: "India",
    organizer: "District listing",
    hostname: "Venue to be announced",
    language: "See listing",
    ...item,
    image: [item.posterUrl, item.backdropUrl],
    originalLanguage: item.releaseDate ? item.language : undefined,
    featured: Boolean(item.featureOrder || item.featured),
    releaseYear: item.releaseDate ? Number(item.releaseDate.slice(0, 4)) : undefined,
    ageRestriction: item.certification === "A" ? "18+" : undefined,
  })));
}
