import { Injectable, type MessageEvent } from "@nestjs/common";
import { Observable, Subject, filter, map } from "rxjs";
import type { TaskEventRecord } from "./projects.types";

type PublishedProjectEvent = {
  projectId: string;
  event: TaskEventRecord;
};

@Injectable()
export class ProjectEventsStreamService {
  private readonly events$ = new Subject<PublishedProjectEvent>();

  publish(projectId: string, event: TaskEventRecord) {
    this.events$.next({ projectId, event });
  }

  stream(projectId: string): Observable<MessageEvent> {
    return this.events$.pipe(
      filter((entry) => entry.projectId === projectId),
      map(({ event }) => ({
        type: "project.event",
        data: event
      }))
    );
  }
}