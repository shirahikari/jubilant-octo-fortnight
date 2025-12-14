"use client";

/**
 * ============================================================================
 * IOTA MARKETPLACE CONTRACT INTEGRATION HOOK
 * ============================================================================
 *
 * This hook contains ALL the marketplace contract interaction logic.
 *
 * ============================================================================
 */

import { useState, useEffect } from "react";
import {
  useCurrentAccount,
  useIotaClient,
  useSignAndExecuteTransaction,
  useIotaClientQuery,
} from "@iota/dapp-kit";
import { Transaction } from "@iota/iota-sdk/transactions";
import { useNetworkVariable } from "@/lib/config";
import type { IotaObjectData } from "@iota/iota-sdk/client";

// ============================================================================
// CONTRACT CONFIGURATION
// ============================================================================

export const CONTRACT_MODULE = "contract";
export const CONTRACT_METHODS = {
  CREATE: "create",
  CREATE_ASSET: "create_asset",
  LIST_ASSET: "list_asset",
  DELIST_ASSET: "delist_asset",
  BUY_ASSET: "buy_asset",
} as const;

// ============================================================================
// TYPES
// ============================================================================

export interface Asset {
  id: string;
  name: string;
  description: string;
  price: number;
  owner: string;
}

export interface MarketplaceListing {
  assetId: string;
  seller: string;
  price: number;
  asset: Asset;
}

// ============================================================================
// DATA EXTRACTION
// ============================================================================

interface MoveObjectFields {
  name?: number[];
  description?: number[];
  price?: string | number;
  owner?: string;
  [key: string]: unknown;
}

function getAssetFields(data: IotaObjectData): Asset | null {
  if (data.content?.dataType !== "moveObject") {
    return null;
  }

  const fields = data.content.fields as MoveObjectFields;
  if (!fields) return null;

  return {
    id: data.objectId,
    name: Buffer.from(fields.name || []).toString("utf-8"),
    description: Buffer.from(fields.description || []).toString("utf-8"),
    price:
      typeof fields.price === "string"
        ? parseInt(fields.price, 10)
        : fields.price || 0,
    owner: String(fields.owner || ""),
  };
}

// ============================================================================
// MAIN HOOK
// ============================================================================

export interface ContractState {
  isLoading: boolean;
  isPending: boolean;
  hash: string | undefined;
  error: Error | null;
}

export interface MarketplaceActions {
  createMarketplace: () => Promise<void>;
  createAsset: (
    name: string,
    description: string,
    price: number
  ) => Promise<void>;
  listAsset: (assetId: string) => Promise<void>;
  delistAsset: (assetId: string) => Promise<void>;
  buyAsset: (assetId: string, price: number) => Promise<void>;
  clearMarketplace: () => void;
  refreshAssets: () => Promise<void>;
}

export const useContract = () => {
  const currentAccount = useCurrentAccount();
  const address = currentAccount?.address;
  const packageId = useNetworkVariable("packageId");
  const iotaClient = useIotaClient();
  const { mutate: signAndExecute, isPending } = useSignAndExecuteTransaction();
  const [marketplaceId, setMarketplaceId] = useState<string | null>(null);
  const [ownedAssets, setOwnedAssets] = useState<Asset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hash, setHash] = useState<string | undefined>();
  const [transactionError, setTransactionError] = useState<Error | null>(null);

  // Load marketplace ID from URL hash
  const [initialHash] = useState(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.slice(1);
      return hash || null;
    }
    return null;
  });

  useEffect(() => {
    if (initialHash && !marketplaceId) {
      setMarketplaceId(initialHash);
    }
  }, [initialHash, marketplaceId]);

  // Fetch marketplace data
  const {
    data: marketplaceData,
    error: queryError,
    refetch,
  } = useIotaClientQuery(
    "getObject",
    {
      id: marketplaceId!,
      options: { showContent: true, showOwner: true },
    },
    {
      enabled: !!marketplaceId,
    }
  );

  // Fetch user's owned assets
  const refreshAssets = async () => {
    if (!address || !packageId) return;

    try {
      const objects = await iotaClient.getOwnedObjects({
        owner: address,
        filter: {
          StructType: `${packageId}::${CONTRACT_MODULE}::Asset`,
        },
        options: { showContent: true },
      });

      const assets = objects.data
        .map((obj) => (obj.data ? getAssetFields(obj.data) : null))
        .filter((asset): asset is Asset => asset !== null);

      setOwnedAssets(assets);
    } catch (error) {
      console.error("Error fetching assets:", error);
    }
  };

  useEffect(() => {
    if (address && packageId) {
      refreshAssets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, packageId]);

  const marketplaceExists = !!marketplaceData?.data;

  // Create marketplace
  const createMarketplace = async () => {
    if (!packageId) return;

    try {
      setIsLoading(true);
      setTransactionError(null);
      setHash(undefined);
      const tx = new Transaction();
      tx.moveCall({
        arguments: [],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.CREATE}`,
      });

      signAndExecute(
        { transaction: tx as never },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest);
            try {
              const { effects } = await iotaClient.waitForTransaction({
                digest,
                options: { showEffects: true },
              });
              const newObjectId = effects?.created?.[0]?.reference?.objectId;
              if (newObjectId) {
                setMarketplaceId(newObjectId);
                if (typeof window !== "undefined") {
                  window.location.hash = newObjectId;
                }
                setIsLoading(false);
              } else {
                setIsLoading(false);
                console.warn("No object ID found in transaction effects");
              }
            } catch (waitError) {
              console.error("Error waiting for transaction:", waitError);
              setIsLoading(false);
            }
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err));
            setTransactionError(error);
            console.error("Error:", err);
            setIsLoading(false);
          },
        }
      );
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setTransactionError(error);
      console.error("Error creating marketplace:", err);
      setIsLoading(false);
    }
  };

  // Create asset
  const createAsset = async (
    name: string,
    description: string,
    price: number
  ) => {
    if (!packageId) return;

    try {
      setIsLoading(true);
      setTransactionError(null);
      const tx = new Transaction();

      const nameBytes = Array.from(new TextEncoder().encode(name));
      const descriptionBytes = Array.from(
        new TextEncoder().encode(description)
      );

      tx.moveCall({
        arguments: [
          tx.pure.vector("u8", nameBytes),
          tx.pure.vector("u8", descriptionBytes),
          tx.pure.u64(price),
        ],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.CREATE_ASSET}`,
      });

      signAndExecute(
        { transaction: tx as never },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest);
            await iotaClient.waitForTransaction({ digest });
            await refreshAssets();
            setIsLoading(false);
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err));
            setTransactionError(error);
            console.error("Error:", err);
            setIsLoading(false);
          },
        }
      );
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setTransactionError(error);
      console.error("Error creating asset:", err);
      setIsLoading(false);
    }
  };

  // List asset
  const listAsset = async (assetId: string) => {
    if (!marketplaceId || !packageId) return;

    try {
      setIsLoading(true);
      setTransactionError(null);
      const tx = new Transaction();
      tx.moveCall({
        arguments: [tx.object(marketplaceId), tx.object(assetId)],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.LIST_ASSET}`,
      });

      signAndExecute(
        { transaction: tx as never },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest);
            await iotaClient.waitForTransaction({ digest });
            await refetch();
            await refreshAssets();
            setIsLoading(false);
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err));
            setTransactionError(error);
            console.error("Error:", err);
            setIsLoading(false);
          },
        }
      );
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setTransactionError(error);
      console.error("Error listing asset:", err);
      setIsLoading(false);
    }
  };

  // Delist asset
  const delistAsset = async (assetId: string) => {
    if (!marketplaceId || !packageId) return;

    try {
      setIsLoading(true);
      setTransactionError(null);
      const tx = new Transaction();
      tx.moveCall({
        arguments: [tx.object(marketplaceId), tx.pure.id(assetId)],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.DELIST_ASSET}`,
      });

      signAndExecute(
        { transaction: tx as never },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest);
            await iotaClient.waitForTransaction({ digest });
            await refetch();
            await refreshAssets();
            setIsLoading(false);
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err));
            setTransactionError(error);
            console.error("Error:", err);
            setIsLoading(false);
          },
        }
      );
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setTransactionError(error);
      console.error("Error delisting asset:", err);
      setIsLoading(false);
    }
  };

  // Buy asset
  const buyAsset = async (assetId: string, price: number) => {
    if (!marketplaceId || !packageId) return;

    try {
      setIsLoading(true);
      setTransactionError(null);
      const tx = new Transaction();

      const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(price)]);

      tx.moveCall({
        arguments: [tx.object(marketplaceId), tx.pure.id(assetId), coin],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.BUY_ASSET}`,
      });

      signAndExecute(
        { transaction: tx as never },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest);
            await iotaClient.waitForTransaction({ digest });
            await refetch();
            await refreshAssets();
            setIsLoading(false);
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err));
            setTransactionError(error);
            console.error("Error:", err);
            setIsLoading(false);
          },
        }
      );
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setTransactionError(error);
      console.error("Error buying asset:", err);
      setIsLoading(false);
    }
  };

  const clearMarketplace = () => {
    setMarketplaceId(null);
    setTransactionError(null);
    if (typeof window !== "undefined") {
      window.location.hash = "";
    }
  };

  const actions: MarketplaceActions = {
    createMarketplace,
    createAsset,
    listAsset,
    delistAsset,
    buyAsset,
    clearMarketplace,
    refreshAssets,
  };

  const contractState: ContractState = {
    isLoading: isLoading || isPending,
    isPending,
    hash,
    error: queryError || transactionError,
  };

  return {
    actions,
    state: contractState,
    marketplaceId,
    marketplaceExists,
    ownedAssets,
  };
};
