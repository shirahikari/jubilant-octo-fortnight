"use client";

/**
 * ============================================================================
 * IOTA MARKETPLACE DAPP COMPONENT
 * ============================================================================
 *
 * This is the main marketplace integration component.
 *
 * ============================================================================
 */

import { useState } from "react";
import { useCurrentAccount } from "@iota/dapp-kit";
import { useContract } from "@/hooks/useContract";
import {
  Button,
  Container,
  Flex,
  Heading,
  Text,
  TextField,
  TextArea,
  Card,
  Box,
} from "@radix-ui/themes";
import ClipLoader from "react-spinners/ClipLoader";

const MarketplaceIntegration = () => {
  const currentAccount = useCurrentAccount();
  const { actions, state, marketplaceId, ownedAssets } = useContract();

  const [assetName, setAssetName] = useState("");
  const [assetDescription, setAssetDescription] = useState("");
  const [assetPrice, setAssetPrice] = useState("");

  const isConnected = !!currentAccount;

  if (!isConnected) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1rem",
        }}
      >
        <div style={{ maxWidth: "500px", width: "100%" }}>
          <Heading size="6" style={{ marginBottom: "1rem" }}>
            IOTA Marketplace
          </Heading>
          <Text>
            Please connect your wallet to interact with the marketplace.
          </Text>
        </div>
      </div>
    );
  }

  const handleCreateAsset = async () => {
    if (!assetName || !assetDescription || !assetPrice) {
      alert("Please fill in all fields");
      return;
    }
    const price = parseInt(assetPrice);
    if (isNaN(price) || price <= 0) {
      alert("Please enter a valid price");
      return;
    }
    await actions.createAsset(assetName, assetDescription, price);
    setAssetName("");
    setAssetDescription("");
    setAssetPrice("");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "1rem",
        background: "var(--gray-a2)",
      }}
    >
      <Container style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <Heading size="8" style={{ marginBottom: "2rem" }}>
          IOTA Marketplace
        </Heading>

        {!marketplaceId ? (
          <div>
            <Card style={{ marginBottom: "2rem", padding: "1.5rem" }}>
              <Heading size="4" style={{ marginBottom: "1rem" }}>
                Initialize Marketplace
              </Heading>
              <Text style={{ marginBottom: "1rem", display: "block" }}>
                Create a new marketplace to start listing and buying assets.
              </Text>
              <Button
                size="3"
                onClick={actions.createMarketplace}
                disabled={state.isPending}
              >
                {state.isPending ? (
                  <>
                    <ClipLoader size={16} color="white" />
                    <span style={{ marginLeft: "8px" }}>Creating...</span>
                  </>
                ) : (
                  "Create Marketplace"
                )}
              </Button>
            </Card>
            {state.error && (
              <Card style={{ padding: "1rem", background: "var(--red-a3)" }}>
                <Text style={{ color: "var(--red-11)" }}>
                  Error:{" "}
                  {(state.error as Error)?.message || String(state.error)}
                </Text>
              </Card>
            )}
          </div>
        ) : (
          <div>
            <Card style={{ marginBottom: "2rem", padding: "1rem" }}>
              <Text size="2" style={{ color: "var(--gray-a11)" }}>
                Marketplace ID
              </Text>
              <Text
                size="1"
                style={{
                  fontFamily: "monospace",
                  wordBreak: "break-all",
                  display: "block",
                  marginTop: "0.5rem",
                }}
              >
                {marketplaceId}
              </Text>
            </Card>

            {/* Create Asset Section */}
            <Card style={{ marginBottom: "2rem", padding: "1.5rem" }}>
              <Heading size="5" style={{ marginBottom: "1rem" }}>
                Create New Asset
              </Heading>
              <Flex direction="column" gap="3">
                <Box>
                  <Text
                    size="2"
                    style={{ marginBottom: "0.5rem", display: "block" }}
                  >
                    Asset Name
                  </Text>
                  <TextField.Root
                    placeholder="Enter asset name"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                  />
                </Box>
                <Box>
                  <Text
                    size="2"
                    style={{ marginBottom: "0.5rem", display: "block" }}
                  >
                    Description
                  </Text>
                  <TextArea
                    placeholder="Enter asset description"
                    value={assetDescription}
                    onChange={(e) => setAssetDescription(e.target.value)}
                  />
                </Box>
                <Box>
                  <Text
                    size="2"
                    style={{ marginBottom: "0.5rem", display: "block" }}
                  >
                    Price (nano IOTA)
                  </Text>
                  <TextField.Root
                    placeholder="Enter price in nano IOTA"
                    value={assetPrice}
                    onChange={(e) => setAssetPrice(e.target.value)}
                    type="number"
                  />
                </Box>
                <Button onClick={handleCreateAsset} disabled={state.isLoading}>
                  {state.isLoading ? (
                    <>
                      <ClipLoader size={16} color="white" />
                      <span style={{ marginLeft: "8px" }}>Creating...</span>
                    </>
                  ) : (
                    "Create Asset"
                  )}
                </Button>
              </Flex>
            </Card>

            {/* Your Assets Section */}
            <Card style={{ marginBottom: "2rem", padding: "1.5rem" }}>
              <Heading size="5" style={{ marginBottom: "1rem" }}>
                Your Assets
              </Heading>
              {ownedAssets.length === 0 ? (
                <Text style={{ color: "var(--gray-a11)" }}>
                  You don&apos;t own any assets yet.
                </Text>
              ) : (
                <Flex direction="column" gap="3">
                  {ownedAssets.map((asset) => (
                    <Card
                      key={asset.id}
                      style={{ padding: "1rem", background: "var(--gray-a3)" }}
                    >
                      <Flex justify="between" align="start">
                        <Box style={{ flex: 1 }}>
                          <Heading size="3" style={{ marginBottom: "0.5rem" }}>
                            {asset.name}
                          </Heading>
                          <Text
                            size="2"
                            style={{
                              color: "var(--gray-a11)",
                              marginBottom: "0.5rem",
                              display: "block",
                            }}
                          >
                            {asset.description}
                          </Text>
                          <Text size="2" style={{ fontWeight: "bold" }}>
                            Price: {asset.price.toLocaleString()} nano IOTA
                          </Text>
                          <Text
                            size="1"
                            style={{
                              color: "var(--gray-a11)",
                              marginTop: "0.5rem",
                              display: "block",
                              fontFamily: "monospace",
                            }}
                          >
                            ID: {asset.id}
                          </Text>
                        </Box>
                        <Flex gap="2">
                          <Button
                            size="2"
                            onClick={() => actions.listAsset(asset.id)}
                            disabled={state.isLoading}
                          >
                            {state.isLoading ? (
                              <ClipLoader size={14} color="white" />
                            ) : (
                              "List"
                            )}
                          </Button>
                        </Flex>
                      </Flex>
                    </Card>
                  ))}
                </Flex>
              )}
            </Card>

            {/* Transaction Status */}
            {state.hash && (
              <Card
                style={{
                  marginTop: "1rem",
                  padding: "1rem",
                  background: "var(--green-a3)",
                }}
              >
                <Text
                  size="2"
                  style={{
                    display: "block",
                    marginBottom: "0.5rem",
                    color: "var(--green-11)",
                  }}
                >
                  Transaction Hash
                </Text>
                <Text
                  size="2"
                  style={{
                    fontFamily: "monospace",
                    wordBreak: "break-all",
                    color: "var(--green-11)",
                  }}
                >
                  {state.hash}
                </Text>
              </Card>
            )}

            {state.error && (
              <Card
                style={{
                  marginTop: "1rem",
                  padding: "1rem",
                  background: "var(--red-a3)",
                }}
              >
                <Text style={{ color: "var(--red-11)" }}>
                  Error:{" "}
                  {(state.error as Error)?.message || String(state.error)}
                </Text>
              </Card>
            )}
          </div>
        )}
      </Container>
    </div>
  );
};

export default MarketplaceIntegration;
