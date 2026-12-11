/**
 * User-scoped backend calls. Every call is authorised by the session,
 * not by an id from the client.
 */
export function createUserService({ http }) {
  return {
    mySync() {
      return http.rpc('my_sync');
    },
    savePushSubscription({ endpoint, p256dh, auth, lang = null, plan = null }) {
      return http.rpc('save_push_subscription', {
        p_endpoint: endpoint,
        p_p256dh: p256dh,
        p_auth: auth,
        p_lang: lang,
        p_plan: plan,
      });
    },
    deletePushSubscription(endpoint) {
      return http.rpc('delete_push_subscription', { p_endpoint: endpoint });
    },
  };
}
