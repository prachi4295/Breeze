import * as React from 'react';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  canRoleTransitionOrder,
  formatMoneyINR,
  type OrderStatus,
} from '@crochet-studio/shared';
import { Gift, Send } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { appConfig } from '@/config/env';
import { services } from '@/services';

export function MyOrdersPage(): React.JSX.Element {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => services.data.listOrders(),
    enabled: appConfig.demoMode,
  });

  const transitionMutation = useMutation({
    mutationFn: ({ orderId, nextStatus }: { orderId: string; nextStatus: OrderStatus }) =>
      services.data.transitionOrder(orderId, nextStatus, 'buyer'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const messageMutation = useMutation({
    mutationFn: ({ orderId, body }: { orderId: string; body: string }) =>
      services.data.addOrderMessage(orderId, 'buyer', body),
    onSuccess: (_, vars) => {
      setDrafts((prev) => ({ ...prev, [vars.orderId]: '' }));
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="sage">Phase 6 Active</Badge>
          <Badge variant="rose">Demo Session Orders (Not AWS)</Badge>
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">My Orders</h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          Track order status, gift notes, and seller messages. Actions are strictly enforced by
          the shared order state machine.
        </p>
      </div>

      {!appConfig.demoMode ? (
        <Card>
          <CardHeader>
            <CardTitle>AWS Persistence Pending (Phase 7)</CardTitle>
            <CardDescription>
              Order tracking requires DynamoDB wiring (Phase 7). Enable{' '}
              <code>VITE_DEMO_MODE=true</code> to inspect demo orders.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : isLoading ? (
        <p className="text-sm text-charcoal-muted">Loading orders…</p>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-charcoal-muted">
            You have no orders yet. Place a mock order in the Marketplace.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const canCancel = canRoleTransitionOrder(order.status, 'cancelled', 'buyer');
            const canConfirmDelivery = canRoleTransitionOrder(order.status, 'delivered', 'buyer');
            const draft = drafts[order.id] ?? '';

            return (
              <Card key={order.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>{order.listingTitle}</CardTitle>
                    <Badge variant="lavender" className="capitalize">
                      {order.status.replaceAll('_', ' ')}
                    </Badge>
                  </div>
                  <CardDescription>
                    Order {order.id} · Seller: {order.sellerName} · Qty: {order.quantity} · Total:{' '}
                    <strong>{formatMoneyINR(order.total)}</strong>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {order.gift.isGift && (
                    <div className="flex items-start gap-2 rounded-xl bg-muted-pink/40 px-3 py-2 text-xs text-charcoal">
                      <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Gift for {order.gift.recipientName || 'Recipient'}:</strong>{' '}
                        {order.gift.message || '(No note)'} (Wrap fee:{' '}
                        {formatMoneyINR(order.gift.giftWrapFee)})
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {canConfirmDelivery && (
                      <Button
                        size="sm"
                        disabled={transitionMutation.isPending}
                        onClick={() =>
                          transitionMutation.mutate({ orderId: order.id, nextStatus: 'delivered' })
                        }
                      >
                        Confirm Delivered
                      </Button>
                    )}
                    {canCancel && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={transitionMutation.isPending}
                        onClick={() =>
                          transitionMutation.mutate({ orderId: order.id, nextStatus: 'cancelled' })
                        }
                      >
                        Cancel Order
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-charcoal/12 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-charcoal">Order Messages</h3>
                      <span className="text-[11px] text-charcoal-muted">
                        Updates every ~10 seconds (polling)
                      </span>
                    </div>
                    {order.messages.length === 0 ? (
                      <p className="text-xs text-charcoal-muted">No messages yet.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {order.messages.map((msg) => (
                          <li
                            key={msg.id}
                            className="rounded-lg bg-ivory px-3 py-2 text-xs text-charcoal border border-charcoal/10"
                          >
                            <strong>
                              {msg.senderName} ({msg.senderRole}):
                            </strong>{' '}
                            {msg.body}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        aria-label={`Message seller for order ${order.id}`}
                        placeholder="Message seller…"
                        value={draft}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        className="flex-1 rounded-lg border border-charcoal/20 bg-ivory px-3 py-1.5 text-xs text-charcoal"
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!draft.trim() || messageMutation.isPending}
                        onClick={() => messageMutation.mutate({ orderId: order.id, body: draft })}
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Send
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
