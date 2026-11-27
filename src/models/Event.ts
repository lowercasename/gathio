import mongoose from "mongoose";

export interface ICustomQuestionAnswer {
  questionId: string;
  // A snapshot of the question prompt at the time of answering, so answers
  // stay legible if the host later edits or removes the question
  prompt: string;
  answer: string;
}

export interface ICustomQuestion {
  id: string;
  prompt: string;
  type: "text" | "multipleChoice";
  // Always present; empty for text questions
  options: string[];
}

export const maxCustomQuestions = 6;
export const maxCustomQuestionOptions = 10;
export const maxCustomQuestionPromptLength = 200;
export const maxCustomQuestionAnswerLength = 500;
export const maxPlusOnesLimit = 10;

export interface IAttendee {
  name: string;
  status?: string;
  email?: string;
  removalPassword?: string;
  id?: string;
  number?: number;
  created?: Date;
  _id: string;
  visibility?: "public" | "private";
  approved?: boolean; // Host has approved this attendee to view protected info
  answers?: ICustomQuestionAnswer[];
}

export interface IReply {
  id: string;
  author: string;
  content: string;
  timestamp: Date;
}

export interface IComment {
  id: string;
  author: string;
  content: string;
  timestamp: Date;
  activityJson?: string;
  actorJson?: string;
  activityId?: string;
  actorId?: string;
  replies?: IReply[];
}

export interface IFollower {
  followId?: string;
  actorId?: string;
  actorJson?: string;
  name?: string;
}

export interface IActivityPubMessage {
  id?: string;
  content?: string;
}

export interface IEvent extends mongoose.Document {
  id: string;
  type: string;
  name: string;
  location: string;
  start: Date;
  end: Date;
  timezone: string;
  description: string;
  image?: string;
  url?: string;
  creatorEmail?: string;
  hostName?: string;
  viewPassword?: string;
  editPassword?: string;
  editToken?: string;
  eventGroup?: mongoose.Types.ObjectId;
  usersCanAttend?: boolean;
  showUsersList?: boolean;
  usersCanComment?: boolean;
  usersCanCommentAfterEnd?: boolean;
  firstLoad?: boolean;
  attendees?: IAttendee[];
  maxAttendees?: number;
  maxPlusOnes?: number | null;
  comments?: IComment[];
  activityPubActor?: string;
  activityPubEvent?: string;
  publicKey?: string;
  privateKey?: string;
  followers?: IFollower[];
  activityPubMessages?: IActivityPubMessage[];
  showOnPublicList?: boolean;
  approveRegistrations?: boolean; // Per-event: hide location until attendee approved
  customQuestions?: ICustomQuestion[];
}

export const getApprovedAttendeeCount = (
  event: Pick<IEvent, "attendees" | "approveRegistrations">,
): number => {
  if (!event.attendees) return 0;
  return event.attendees.reduce((acc, a) => {
    if (a.status !== "attending") return acc;
    if (event.approveRegistrations && !a.approved) return acc;
    return acc + (a.number || 1);
  }, 0);
};

const CustomQuestionAnswers = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true,
      trim: true,
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
    },
    answer: {
      type: String,
      required: true,
      trim: true,
      maxlength: maxCustomQuestionAnswerLength,
    },
  },
  { _id: false },
);

const CustomQuestions = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
      maxlength: maxCustomQuestionPromptLength,
    },
    type: {
      type: String,
      enum: ["text", "multipleChoice"],
      default: "text",
    },
    options: [
      {
        type: String,
        trim: true,
        maxlength: maxCustomQuestionPromptLength,
      },
    ],
  },
  { _id: false },
);

const Attendees = new mongoose.Schema({
  name: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    trim: true,
  },
  email: {
    type: String,
    trim: true,
  },
  removalPassword: {
    type: String,
    trim: true,
    unique: true,
    sparse: true,
  },
  id: {
    type: String,
    trim: true,
    unique: true,
    sparse: true,
  },
  // The number of people that are attending under one 'attendee' object
  number: {
    type: Number,
    trim: true,
    default: 1,
  },
  visibility: {
    type: String,
    trim: true,
    default: "public",
  },
  created: Date,
  approved: {
    type: Boolean,
    default: false,
  },
  answers: [CustomQuestionAnswers],
});

const Followers = new mongoose.Schema(
  {
    // this is the id of the original follow *request*, which we use to validate Undo events
    followId: {
      type: String,
      trim: true,
    },
    // this is the actual remote user profile id
    actorId: {
      type: String,
      trim: true,
    },
    // this is the stringified JSON of the entire user profile
    actorJson: {
      type: String,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
    },
  },
  { _id: false },
);

const ReplySchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
  },
  author: {
    type: String,
    trim: true,
    required: true,
  },
  content: {
    type: String,
    trim: true,
    required: true,
  },
  timestamp: {
    type: Date,
    trim: true,
    required: true,
  },
});

const ActivityPubMessages = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
  },
  content: {
    type: String,
    trim: true,
    required: true,
  },
});

const CommentSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
  },
  author: {
    type: String,
    trim: true,
    required: true,
  },
  content: {
    type: String,
    trim: true,
    required: true,
  },
  timestamp: {
    type: Date,
    trim: true,
    required: true,
  },
  activityJson: {
    type: String,
    trim: true,
  },
  actorJson: {
    type: String,
    trim: true,
  },
  activityId: {
    type: String,
    trim: true,
  },
  actorId: {
    type: String,
    trim: true,
  },
  replies: [ReplySchema],
});

const EventSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
  },
  type: {
    type: String,
    trim: true,
    required: true,
  },
  name: {
    type: String,
    trim: true,
    required: true,
  },
  location: {
    type: String,
    trim: true,
    required: true,
  },
  start: {
    // Stored as a UTC timestamp
    type: Date,
    trim: true,
    required: true,
  },
  end: {
    // Stored as a UTC timestamp
    type: Date,
    trim: true,
    required: true,
  },
  timezone: {
    type: String,
    default: "Etc/UTC",
  },
  description: {
    type: String,
    trim: true,
    required: true,
  },
  image: {
    type: String,
    trim: true,
  },
  url: {
    type: String,
    trim: true,
  },
  creatorEmail: {
    type: String,
    trim: true,
  },
  hostName: {
    type: String,
    trim: true,
  },
  viewPassword: {
    type: String,
    trim: true,
  },
  editPassword: {
    type: String,
    trim: true,
  },
  editToken: {
    type: String,
    trim: true,
    minlength: 32,
    maxlength: 32,
  },
  eventGroup: { type: mongoose.Schema.Types.ObjectId, ref: "EventGroup" },
  usersCanAttend: {
    type: Boolean,
    trim: true,
    default: false,
  },
  showUsersList: {
    type: Boolean,
    trim: true,
    default: false,
  },
  usersCanComment: {
    type: Boolean,
    trim: true,
    default: false,
  },
  // Deliberately has no default (see IEvent)
  usersCanCommentAfterEnd: {
    type: Boolean,
  },
  firstLoad: {
    type: Boolean,
    trim: true,
    default: true,
  },
  attendees: [Attendees],
  maxAttendees: {
    type: Number,
  },
  maxPlusOnes: {
    type: Number,
    min: 0,
    max: maxPlusOnesLimit,
    default: null,
  },
  comments: [CommentSchema],
  activityPubActor: {
    type: String,
    trim: true,
  },
  activityPubEvent: {
    type: String,
    trim: true,
  },
  publicKey: {
    type: String,
    trim: true,
  },
  privateKey: {
    type: String,
    trim: true,
  },
  followers: [Followers],
  activityPubMessages: [ActivityPubMessages],
  showOnPublicList: {
    type: Boolean,
    default: false,
  },
  approveRegistrations: {
    type: Boolean,
    default: false,
  },
  customQuestions: [CustomQuestions],
});

export default mongoose.model<IEvent>("Event", EventSchema);
