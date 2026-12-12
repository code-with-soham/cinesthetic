import { Router } from "express";
import { Review } from "./review.model.js";
import { authenticate } from "../../middleware/auth.middleware.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.itemId) {
      filter.itemId = String(req.query.itemId);
    }
    const reviews = await Review.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      data: reviews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to fetch reviews",
    });
  }
});

router.post("/", authenticate, async (req, res) => {
  try {
    const { itemId, itemType, rating, comment = "" } = req.body ?? {};
    const numRating = Number(rating);

    if (!itemId || !["movie", "event"].includes(itemType)) {
      return res.status(400).json({
        success: false,
        message: "Valid itemId and itemType ('movie' | 'event') are required",
      });
    }
    if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    const cleanComment = String(comment || "").trim().slice(0, 600);
    const existing = await Review.findOne({
      itemId: String(itemId),
      userId: String(req.user.id),
    });

    if (existing) {
      existing.rating = numRating;
      existing.comment = cleanComment;
      existing.authorName = req.user.fullName || existing.authorName;
      await existing.save();
      return res.status(200).json({
        success: true,
        data: existing.toObject(),
        message: "Review updated",
      });
    }

    const created = await Review.create({
      itemId: String(itemId),
      itemType,
      userId: String(req.user.id),
      authorName: req.user.fullName || req.user.email || "CINESTHETIC Member",
      rating: numRating,
      comment: cleanComment,
      helpfulCount: 0,
      helpfulByUserIds: [],
    });

    return res.status(201).json({
      success: true,
      data: created.toObject(),
      message: "Review published",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to save review",
    });
  }
});

router.post("/:id/helpful", authenticate, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    const userId = String(req.user.id);
    const already = review.helpfulByUserIds.includes(userId);
    if (already) {
      review.helpfulByUserIds = review.helpfulByUserIds.filter((id) => id !== userId);
    } else {
      review.helpfulByUserIds.push(userId);
    }
    review.helpfulCount = review.helpfulByUserIds.length;
    await review.save();

    return res.status(200).json({
      success: true,
      data: review.toObject(),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to toggle helpful vote",
    });
  }
});

export default router;
