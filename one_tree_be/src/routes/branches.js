import { Router } from "express";
import multer from "multer";
import {
  addBranch,
  getBranches,
  addNodeToBranch,
  toggleNode,
} from "../controllers/branch.controller.js";
import {uploadFile} from "../controllers/nodeController.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });
const parseUpload = (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) {
      console.error("Multipart upload parsing failed:", error.message);
      return res.status(400).json({ error: "Invalid multipart upload." });
    }
    next();
  });
};

router.get("/", getBranches);
router.post("/", addBranch);
router.post("/:branchId/nodes", addNodeToBranch);
router.patch("/nodes/:nodeId/toggle", toggleNode);
router.post("/nodes/:nodeId/upload", parseUpload, uploadFile);
export default router;
