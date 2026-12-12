import { Router } from "express";
import { eventController } from "../modules/event/controllers/eventController.js";
import { eventService } from "../modules/event/services/eventService.js";
import { eventRepository } from "../modules/event/repositories/eventRepositry.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

const EventRepository = new eventRepository();
const EventService = new eventService(EventRepository);
const EventController = new eventController(EventService);

router.post("/createEvents", requireAdmin, (req, res) => EventController.createEvent(req, res));
router.get("/getEvents", (req, res) => EventController.getAllEvents(req, res));
router.get("/events/:id", (req, res) => EventController.getEventById(req, res));
router.put("/updateEvents/:id", requireAdmin, (req, res) => EventController.updateEvent(req, res));
router.delete("/deleteEvents/:id", requireAdmin, (req, res) => EventController.deleteEvent(req, res));

export const eventRoutes = router;
