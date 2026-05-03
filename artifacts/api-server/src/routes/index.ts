import { Router, type IRouter } from "express";
import healthRouter from "./health";
import conversationsRouter from "./conversations";
import callsRouter from "./calls";
import statsRouter from "./stats";
import setupRouter from "./setup";
import webhooksRouter from "./webhooks";

const router: IRouter = Router();

router.use(healthRouter);
router.use(conversationsRouter);
router.use(callsRouter);
router.use(statsRouter);
router.use(setupRouter);
router.use(webhooksRouter);

export default router;
