import { useQuery } from "@tanstack/react-query";
import { publicSupportApi } from "@/lib/api/publicSupport";

export function usePublicSupportLink(orgId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ["organization", orgId, "public-support-link"],
    queryFn: () => publicSupportApi.getLink(orgId!),
    enabled: Boolean(orgId) && enabled,
    staleTime: 5 * 60 * 1000,
  });
}
