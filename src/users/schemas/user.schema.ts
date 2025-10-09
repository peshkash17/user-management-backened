import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class User extends Document {
  @Prop({ required: true })
  firstName!: string;

  @Prop({ required: true })
  lastName!: string;

  @Prop({ required: true, unique: true })
  email!: string;

  @Prop({ required: true })
  phone!: string;

  @Prop()
  address!: string;

  // ✅ Active / Inactive
  @Prop({ required: true, enum: ['active', 'inactive'], default: 'active' })
  status!: string;

  // ✅ Gender Male / Female
  @Prop({ required: true, enum: ['male', 'female'] })
  gender!: string;

  // ✅ Location (free text)
  @Prop()
  location!: string;

  // ✅ Profile picture URL
  @Prop()
  profile!: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
