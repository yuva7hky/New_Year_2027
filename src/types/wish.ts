export interface WishData {
  id?: string;
  name: string;
  message: string;
  photoUrl: string;
  createdAt?: string;
}

export type AppStage =
  | 'form'            // User 1 enters photo, name, message
  | 'ready-to-light'  // Background city + cracker + Liquid Glass hand indicator
  | 'demo1'           // Countdown 3-2-1, rocket launch, chrysanthemum fireworks, "Happy New Year 2027", spark rain
  | 'demo2-envelope'  // Pink wireframe envelope + rose wax seal + "for <Name>"
  | 'demo2-letter'    // Envelope opens -> photo + animated handwritten message
  | 'demo2-morph'     // Words swirl into pink/gold vortex threads weaving the Hero Sky Lantern
  | 'demo2-lanterns'  // All Sky Lanterns with radially feathered photo floating upward
  | 'share'           // Creator: Generate Link & Copy Link card
  | 'receiver-done';  // Receiver: Replay or Create Your Own Wish
