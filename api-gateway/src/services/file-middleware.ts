import { Request } from 'express';
import multer, { StorageEngine } from 'multer';

const storage: StorageEngine = multer.diskStorage({
  /*
  destination: function (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) {
    cb(null, 'uploads/'); // Specify the destination folder for uploaded files
  },
  */
  filename: function (_req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) {
    cb(null, file.originalname); // Use the original file name for storage
  }
});

const upload = multer({ storage });

export default upload;
