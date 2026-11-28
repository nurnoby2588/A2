import type { TokenPayload } from "../utils/tokenHelper";

declare global{
    namespace Express {
        interface Request {
            user?: TokenPayload
        }
    }
}