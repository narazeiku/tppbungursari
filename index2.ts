
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          };

          function response(body: unknown, status = 200) {
            return new Response(JSON.stringify(body), {
                status,
                    headers: {
                          ...corsHeaders,
                                "Content-Type": "application/json",
                                    },
                                      });
                                      }

                                      Deno.serve(async (req) => {
                                        if (req.method === "OPTIONS") {
                                            return new Response("ok", { headers: corsHeaders });
                                              }

                                                if (req.method !== "POST") {
                                                    return response({ success: false, message: "Metode tidak diizinkan." }, 405);
                                                      }

                                                        try {
                                                            const supabaseUrl = Deno.env.get("SUPABASE_URL");
                                                                const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
                                                                    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

                                                                        if (!supabaseUrl || !anonKey || !serviceKey) {
                                                                              return response({
                                                                                      success: false,
                                                                                              message: "Konfigurasi Supabase belum lengkap.",
                                                                                                    }, 500);
                                                                                                        }

                                                                                                            const authHeader = req.headers.get("Authorization");

                                                                                                                if (!authHeader) {
                                                                                                                      return response({
                                                                                                                              success: false,
                                                                                                                                      message: "Sesi login tidak ditemukan.",
                                                                                                                                            }, 401);
                                                                                                                                                }

                                                                                                                                                    const userClient = createClient(supabaseUrl, anonKey, {
                                                                                                                                                          global: {
                                                                                                                                                                  headers: { Authorization: authHeader },
                                                                                                                                                                        },
                                                                                                                                                                            });

                                                                                                                                                                                const {
                                                                                                                                                                                      data: { user },
                                                                                                                                                                                            error: userError,
                                                                                                                                                                                                } = await userClient.auth.getUser();

                                                                                                                                                                                                    if (userError || !user) {
                                                                                                                                                                                                          return response({
                                                                                                                                                                                                                  success: false,
                                                                                                                                                                                                                          message: "Sesi login tidak valid. Silakan login kembali.",
                                                                                                                                                                                                                                }, 401);
                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                        const adminClient = createClient(supabaseUrl, serviceKey);

                                                                                                                                                                                                                                            const { data: adminRow, error: adminError } = await adminClient
                                                                                                                                                                                                                                                  .from("platform_admins")
                                                                                                                                                                                                                                                        .select("user_id")
                                                                                                                                                                                                                                                              .eq("user_id", user.id)
                                                                                                                                                                                                                                                                    .maybeSingle();

                                                                                                                                                                                                                                                                        if (adminError || !adminRow) {
                                                                                                                                                                                                                                                                              return response({
                                                                                                                                                                                                                                                                                      success: false,
                                                                                                                                                                                                                                                                                              message: "Akses ditolak. Hanya Admin Kabupaten yang diizinkan.",
                                                                                                                                                                                                                                                                                                    }, 403);
                                                                                                                                                                                                                                                                                                        }

                                                                                                                                                                                                                                                                                                            const body = await req.json();

                                                                                                                                                                                                                                                                                                                const userId = String(body.user_id ?? "").trim();
                                                                                                                                                                                                                                                                                                                    const bumdesId = String(body.bumdes_id ?? "").trim();

                                                                                                                                                                                                                                                                                                                        const uuidPattern =
                                                                                                                                                                                                                                                                                                                              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

                                                                                                                                                                                                                                                                                                                                  if (!uuidPattern.test(userId) || !bumdesId || bumdesId.length > 30) {
                                                                                                                                                                                                                                                                                                                                        return response({
                                                                                                                                                                                                                                                                                                                                                success: false,
                                                                                                                                                                                                                                                                                                                                                        message: "Data pengguna atau kode desa tidak valid.",
                                                                                                                                                                                                                                                                                                                                                              }, 400);
                                                                                                                                                                                                                                                                                                                                                                  }

                                                                                                                                                                                                                                                                                                                                                                      const { data, error } = await adminClient.rpc(
                                                                                                                                                                                                                                                                                                                                                                            "admin_deactivate_bumdes_member",
                                                                                                                                                                                                                                                                                                                                                                                  {
                                                                                                                                                                                                                                                                                                                                                                                          p_user_id: userId,
                                                                                                                                                                                                                                                                                                                                                                                                  p_bumdes_id: bumdesId,
                                                                                                                                                                                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                                                                                                                                                                                            );

                                                                                                                                                                                                                                                                                                                                                                                                                if (error) {
                                                                                                                                                                                                                                                                                                                                                                                                                      return response({
                                                                                                                                                                                                                                                                                                                                                                                                                              success: false,
                                                                                                                                                                                                                                                                                                                                                                                                                                      message: "Gagal menonaktifkan keanggotaan.",
                                                                                                                                                                                                                                                                                                                                                                                                                                              detail: error.message,
                                                                                                                                                                                                                                                                                                                                                                                                                                                    }, 400);
                                                                                                                                                                                                                                                                                                                                                                                                                                                        }

                                                                                                                                                                                                                                                                                                                                                                                                                                                            return response(data, data?.success ? 200 : 409);

                                                                                                                                                                                                                                                                                                                                                                                                                                                              } catch (error) {
                                                                                                                                                                                                                                                                                                                                                                                                                                                                  return response({
                                                                                                                                                                                                                                                                                                                                                                                                                                                                        success: false,
                                                                                                                                                                                                                                                                                                                                                                                                                                                                              message: "Terjadi kesalahan pada server.",
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  }, 500);
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    });
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    