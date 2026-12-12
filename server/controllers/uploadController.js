import { uploadService } from '../services/uploadService.js';

export function signUpload(req, res, next) {
  try {
    const signaturePayload = uploadService.createUploadSignature({
      purpose: req.body.purpose,
      userRole: req.user.role,
    });
    return res.status(200).json(signaturePayload);
  } catch (err) {
    return next(err);
  }
}
