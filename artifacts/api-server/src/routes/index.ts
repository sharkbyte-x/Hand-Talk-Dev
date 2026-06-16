import { Router, type IRouter } from "express";
import healthRouter from "./health";
import signsRouter from "./signs";
import sessionsRouter from "./sessions";

const router: IRouter = Router();

router.use(healthRouter);
router.use(signsRouter);
router.use(sessionsRouter);

export default router;
