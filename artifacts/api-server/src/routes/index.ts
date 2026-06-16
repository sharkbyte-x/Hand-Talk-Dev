import { Router, type IRouter } from "express";
import healthRouter from "./health";
import signsRouter from "./signs";
import sessionsRouter from "./sessions";
import imagesRouter from "./images";

const router: IRouter = Router();

router.use(healthRouter);
router.use(signsRouter);
router.use(sessionsRouter);
router.use(imagesRouter);

export default router;
