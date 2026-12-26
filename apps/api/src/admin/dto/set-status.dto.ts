import { IsEnum } from "class-validator";
import { EventStatus, OrganizerStatus } from "@prisma/client";

export class SetEventStatusDto { @IsEnum(EventStatus) status!: EventStatus; }
export class SetOrganizerStatusDto { @IsEnum(OrganizerStatus) status!: OrganizerStatus; }
