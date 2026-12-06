import { Router } from "express";
import multer from "multer";
import {
  addBranch,
  getBranches,
  addNodeToBranch,
  toggleNode,
} from "../controllers/branch.controller.js";
import {
  getNode,
  uploadFile,
  saveNodeData,
} from "../controllers/nodeController.js";
import { requireAuth } from "../middlewares/requireAuth.js";

const router = Router();
router.use(requireAuth);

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
router.get("/nodes/:nodeId", getNode);
router.patch("/nodes/:nodeId/toggle", toggleNode);
router.patch("/nodes/:nodeId/save", saveNodeData);
router.post("/nodes/:nodeId/upload", parseUpload, uploadFile);

export default router;
