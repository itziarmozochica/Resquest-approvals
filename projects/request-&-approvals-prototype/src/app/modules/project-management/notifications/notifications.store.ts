import { Injectable, signal } from '@angular/core';

/**
 * Inform-only messages: the partner reads them, there is nothing to answer or approve.
 * The prototype keeps them in memory (no API yet); the seed below is mock data.
 */
export interface InfoNotification {
  id: string;
  launchId: string;
  launchName: string;
  launchCity: string;
  title: string;
  message: string;
  recipients: string;
  createdAt: Date;
  readAt: Date | null;
}

const daysAgo = (days: number): Date => new Date(Date.now() - days * 86_400_000);

const SEED: InfoNotification[] = [
  {
    id: 'ntf-1',
    launchId: '22222222-2222-2222-2222-222222222222',
    launchName: 'Barcelona Light Show',
    launchCity: 'Barcelona',
    title: 'Campaign goes live on Monday',
    message: 'The paid social campaign for the show starts on Monday at 10:00. Nothing to do on your side: this is just so you know.',
    recipients: 'Partner team',
    createdAt: daysAgo(1),
    readAt: null,
  },
  {
    id: 'ntf-2',
    launchId: '11111111-1111-1111-1111-111111111111',
    launchName: 'Madrid Spring Festival',
    launchCity: 'Madrid',
    title: 'New door times published',
    message: 'Doors now open at 18:30 instead of 19:00. The event page and tickets have already been updated.',
    recipients: 'Partner team',
    createdAt: daysAgo(3),
    readAt: daysAgo(2),
  },
];

@Injectable({ providedIn: 'root' })
export class NotificationsStore {
  readonly notifications = signal<InfoNotification[]>(SEED);

  get(id: string): InfoNotification | undefined {
    return this.notifications().find(notification => notification.id === id);
  }

  send(draft: Omit<InfoNotification, 'id' | 'createdAt' | 'readAt'>): InfoNotification {
    const created: InfoNotification = { ...draft, id: `ntf-${Date.now()}`, createdAt: new Date(), readAt: null };
    this.notifications.update(list => [created, ...list]);
    return created;
  }

  markAsRead(id: string): void {
    this.notifications.update(list => list.map(n => (n.id === id && !n.readAt ? { ...n, readAt: new Date() } : n)));
  }

  remove(id: string): void {
    this.notifications.update(list => list.filter(n => n.id !== id));
  }
}
