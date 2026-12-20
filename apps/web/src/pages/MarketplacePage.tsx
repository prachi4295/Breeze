import * as React from 'react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addMoney,
  createMoney,
  formatMoneyINR,
  GIFT_WRAP_FEE_PAISE,
  multiplyMoney,
  type ListingCategory,
  type MarketplaceListing,
} from '@crochet-studio/shared';
import { Gift, ShoppingBag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { appConfig } from '@/config/env';
import { services } from '@/services';

const CATEGORY_LABELS: Record<'all' | ListingCategory, string> = {
  all: 'All Categories',
  finished_goods: 'Finished Goods',
  patterns: 'Patterns',
  yarn_kits: 'Yarn Kits',
  tools: 'Tools',
};

export function MarketplacePage(): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [category, setCategory] = useState<'all' | ListingCategory>('all');
  const [search, setSearch] = useState('');
  const [selectedListing, setSelectedListing] = useState<MarketplaceListing | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isGift, setIsGift] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['listings'],
    queryFn: () => services.data.listListings(),
    enabled: appConfig.demoMode,
  });

  const visibleListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter(
      (item) =>
        item.active &&
        (category === 'all' || item.category === category) &&
        (!q ||
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.sellerName.toLowerCase().includes(q)),
    );
  }, [listings, category, search]);

  const orderMutation = useMutation({
    mutationFn: () => {
      if (!selectedListing) throw new Error('Select a listing first.');
      return services.data.placeOrder({
        listingId: selectedListing.id,
        quantity,
        isGift,
        recipientName,
        giftMessage,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate('/my-orders');
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place demo order.');
    },
  });

  const draftTotal = selectedListing
    ? addMoney(
        multiplyMoney(selectedListing.price, quantity),
        createMoney(isGift ? GIFT_WRAP_FEE_PAISE : 0),
      )
    : null;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="sage">Phase 6 Active</Badge>
          <Badge variant="rose">MOCK Orders (Not Charged)</Badge>
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-charcoal">Marketplace</h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          Multi-vendor handmade crochet goods, yarn kits, and tools with optional gifting. All
          prices are stored in exact INR integer paise.
        </p>
      </div>

      {!appConfig.demoMode ? (
        <Card>
          <CardHeader>
            <CardTitle>AWS Persistence Pending (Phase 7)</CardTitle>
            <CardDescription>
              Marketplace DynamoDB tables and payment gateway are not connected yet. Set{' '}
              <code>VITE_DEMO_MODE=true</code> to browse local demo listings.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              aria-label="Search marketplace products or vendors"
              placeholder="Search products, yarn kits, or vendors..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-[220px] flex-1 rounded-xl border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {(Object.keys(CATEGORY_LABELS) as Array<'all' | ListingCategory>).map((key) => (
              <Button
                key={key}
                size="sm"
                variant={category === key ? 'default' : 'outline'}
                aria-pressed={category === key}
                onClick={() => setCategory(key)}
              >
                {CATEGORY_LABELS[key]}
              </Button>
            ))}
            </div>
          </div>

          {isLoading ? (
            <p className="text-sm text-charcoal-muted">Loading listings…</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visibleListings.map((listing) => (
                <Card key={listing.id} className="flex flex-col">
                  <div
                    className="h-24 rounded-t-2xl border-b border-charcoal/10"
                    style={{ backgroundColor: listing.accentHex }}
                    aria-hidden="true"
                  />
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="cream">{CATEGORY_LABELS[listing.category]}</Badge>
                      <span className="text-xs text-charcoal-muted">Stock: {listing.stock}</span>
                    </div>
                    <CardTitle className="mt-1">{listing.title}</CardTitle>
                    <CardDescription>by {listing.sellerName}</CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto space-y-3">
                    <p className="text-xs text-charcoal-muted">{listing.description}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg font-bold text-charcoal">
                        {formatMoneyINR(listing.price)}
                      </span>
                      <Button
                        size="sm"
                        disabled={listing.stock <= 0}
                        onClick={() => {
                          setSelectedListing(listing);
                          setQuantity(1);
                          setIsGift(false);
                          setRecipientName('');
                          setGiftMessage('');
                          setErrorMsg(null);
                        }}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                        Order
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {selectedListing && draftTotal && (
            <Card className="border-charcoal/25 bg-cream">
              <CardHeader>
                <CardTitle>Order Checkout (Demo Mock — Not Charged)</CardTitle>
                <CardDescription>
                  {selectedListing.title} · Seller: {selectedListing.sellerName}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-charcoal">
                    Quantity (max {selectedListing.stock})
                    <input
                      type="number"
                      min={1}
                      max={selectedListing.stock}
                      value={quantity}
                      onChange={(e) =>
                        setQuantity(
                          Math.min(selectedListing.stock, Math.max(1, Number(e.target.value) || 1)),
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                    />
                  </label>

                  <label className="flex items-center gap-2 self-end pb-2 text-xs font-medium text-charcoal cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isGift}
                      onChange={(e) => setIsGift(e.target.checked)}
                      className="h-4 w-4 accent-charcoal"
                    />
                    <Gift className="h-4 w-4" aria-hidden="true" />
                    Add Gift Wrap (+{formatMoneyINR(createMoney(GIFT_WRAP_FEE_PAISE))})
                  </label>

                  {isGift && (
                    <>
                      <label className="block text-xs font-medium text-charcoal">
                        Recipient Name
                        <input
                          type="text"
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                        />
                      </label>
                      <label className="block text-xs font-medium text-charcoal">
                        Gift Note
                        <input
                          type="text"
                          value={giftMessage}
                          onChange={(e) => setGiftMessage(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-charcoal/20 bg-ivory px-3 py-2 text-sm text-charcoal"
                        />
                      </label>
                    </>
                  )}
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl bg-muted-pink/70 px-3 py-2 text-xs text-charcoal"
                  >
                    {errorMsg}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/12 pt-4">
                  <div className="text-sm text-charcoal">
                    Total: <strong className="text-lg">{formatMoneyINR(draftTotal)}</strong>{' '}
                    <span className="text-xs text-charcoal-muted">
                      ({draftTotal.amountPaise} paise)
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setSelectedListing(null)}>
                      Cancel
                    </Button>
                    <Button
                      disabled={orderMutation.isPending}
                      onClick={() => orderMutation.mutate()}
                    >
                      Place Mock Order
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
