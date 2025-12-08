<?php
require_once __DIR__ . '/Database.php';

class ChatModel {
    private $db;
    private $pdo;

    public function __construct() {
        $this->db = new Database();
        $this->pdo = $this->db->connect();
    }


    // get all chat rooms for a user (buyer or seller)
    public function getChatRooms($userId, $role) {
    try {

        if ($role === 'BUYER') {
            $query = "
            SELECT
                cr.store_id,
                cr.buyer_id,
                s.store_name,
                s.store_logo_path,

                -- Last message preview
                (
                    SELECT 
                        CASE 
                            WHEN message_type = 'text' THEN content
                            WHEN message_type = 'image' THEN 'Anda mengirim Foto'
                            WHEN message_type = 'item_preview' THEN 'Anda mengirim Item'
                            ELSE 'Pesan'
                        END
                    FROM chat_messages
                    WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
                    ORDER BY created_at DESC
                    LIMIT 1
                ) AS last_message_preview,

                -- Last message timestamp
                (
                    SELECT created_at
                    FROM chat_messages
                    WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
                    ORDER BY created_at DESC
                    LIMIT 1
                ) AS last_message_at,

                -- Unread count
                (
                    SELECT COUNT(*) 
                    FROM chat_messages
                    WHERE store_id = cr.store_id
                    AND buyer_id = cr.buyer_id
                    AND sender_id != :userId
                    AND is_read = false
                ) AS unread_count

            FROM chat_room cr
            JOIN store s ON cr.store_id = s.store_id
            WHERE cr.buyer_id = :userId
            ORDER BY last_message_at DESC NULLS LAST;
            ";
        } else {
            // SELLER
            $query = "
                SELECT
                    cr.store_id,
                    cr.buyer_id,
                    u.name AS buyer_name,
                    s.store_name,
                    s.store_logo_path,

                    (
                        SELECT 
                            CASE 
                                WHEN cm.message_type = 'text' THEN cm.content

                                WHEN cm.message_type = 'image' THEN 
                                    CASE WHEN cm.sender_id = :userId 
                                        THEN 'Anda mengirim Foto'
                                        ELSE 'Mengirim Foto'
                                    END

                                WHEN cm.message_type = 'item_preview' THEN 
                                    CASE WHEN cm.sender_id = :userId 
                                        THEN 'Anda mengirim Item'
                                        ELSE 'Mengirim Item'
                                    END

                                ELSE 'Pesan'
                            END
                        FROM chat_messages cm
                        WHERE cm.store_id = cr.store_id 
                        AND cm.buyer_id = cr.buyer_id
                        ORDER BY cm.created_at DESC
                        LIMIT 1
                    ) AS last_message_preview,

                    (
                        SELECT created_at
                        FROM chat_messages cm
                        WHERE cm.store_id = cr.store_id 
                        AND cm.buyer_id = cr.buyer_id
                        ORDER BY cm.created_at DESC
                        LIMIT 1
                    ) AS last_message_at,

                    (
                        SELECT COUNT(*) 
                        FROM chat_messages cm
                        WHERE cm.store_id = cr.store_id
                        AND cm.buyer_id = cr.buyer_id
                        AND cm.sender_id != :userId
                        AND cm.is_read = false
                    ) AS unread_count

                FROM chat_room cr
                JOIN store s ON s.store_id = cr.store_id
                JOIN \"user\" u ON u.user_id = cr.buyer_id
                WHERE s.user_id = :userId
                ORDER BY last_message_at DESC NULLS LAST
            ";
        }


        $stmt = $this->pdo->prepare($query);
        $stmt->execute(['userId' => $userId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);

    } catch (PDOException $e) {
        throw new Exception("Error fetching chat rooms: " . $e->getMessage());
    }
}

    // Get messages in a chat room with pagination
    public function getMessages($storeId, $buyerId, $limit = 50, $offset = 0) {
        try {
            $query = "SELECT 
                message_id,
                store_id,
                buyer_id,
                sender_id,
                message_type,
                content,
                product_id,
                is_read,
                created_at
            FROM chat_messages
            WHERE store_id = ? AND buyer_id = ?
            ORDER BY created_at ASC
            LIMIT ? OFFSET ?";

            $stmt = $this->pdo->prepare($query);
            $stmt->execute([$storeId, $buyerId, $limit, $offset]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            throw new Exception("Error fetching messages: " . $e->getMessage());
        }
    }

    // Get unread messages count for a user
    public function getUnreadCount($userId) {
        try {
            $queryRole = "SELECT role FROM \"user\" WHERE user_id = ?";
            $stmt = $this->pdo->prepare($queryRole);
            $stmt->execute([$userId]);
            $role = $stmt->fetchColumn();

            if (!$role) {
                throw new Exception("User not found");
            }

            // BUYER: unread messages from SELLER
            if ($role === 'BUYER') {
                $query = "
                    SELECT COUNT(*) AS unread
                    FROM chat_messages
                    WHERE buyer_id = ?
                    AND sender_id != ?
                    AND is_read = false
                ";
                $stmt = $this->pdo->prepare($query);
                $stmt->execute([$userId, $userId]);
            }

            // SELLER: unread messages from BUYER
            else {
                $query = "
                    SELECT COUNT(*) AS unread
                    FROM chat_messages cm
                    WHERE cm.store_id IN (SELECT store_id FROM store WHERE user_id = ?)
                    AND cm.sender_id != ?
                    AND cm.is_read = false
                ";
                $stmt = $this->pdo->prepare($query);
                $stmt->execute([$userId, $userId]);
            }

            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return $row['unread'] ?? 0;

        } catch (PDOException $e) {
            throw new Exception("Error getting unread count: " . $e->getMessage());
        }
    }

    // create or get existing chat room
    public function getOrCreateChatRoom($storeId, $buyerId) {
        try {
            // Check if room exists
            $checkQuery = "SELECT * FROM chat_room WHERE store_id = ? AND buyer_id = ?";
            $stmt = $this->pdo->prepare($checkQuery);
            $stmt->execute([$storeId, $buyerId]);
            $existing = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($existing) {
                return $existing;
            }

            // Create new room
            $createQuery = "INSERT INTO chat_room (store_id, buyer_id, created_at, updated_at)
                           VALUES (?, ?, NOW(), NOW())
                           RETURNING *";
            $stmt = $this->pdo->prepare($createQuery);
            $stmt->execute([$storeId, $buyerId]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            throw new Exception("Error creating/getting chat room: " . $e->getMessage());
        }
    }

    // save a message
    public function saveMessage($storeId, $buyerId, $senderId, $messageType, $content, $productId = null) {
        try {
            // ensure chat room exists
            $this->getOrCreateChatRoom($storeId, $buyerId);

            // insert message
            $query = "INSERT INTO chat_messages 
                     (store_id, buyer_id, sender_id, message_type, content, product_id, is_read, created_at)
                     VALUES (?, ?, ?, ?, ?, ?, false, NOW())
                     RETURNING message_id, store_id, buyer_id, sender_id, message_type, content, product_id, is_read, created_at";
            
            $stmt = $this->pdo->prepare($query);
            $stmt->execute([$storeId, $buyerId, $senderId, $messageType, $content, $productId]);
            $message = $stmt->fetch(PDO::FETCH_ASSOC);

            // update chat room last_message_at
            $updateQuery = "UPDATE chat_room SET last_message_at = NOW(), updated_at = NOW()
                           WHERE store_id = ? AND buyer_id = ?";
            $updateStmt = $this->pdo->prepare($updateQuery);
            $updateStmt->execute([$storeId, $buyerId]);

            return $message;
        } catch (PDOException $e) {
            throw new Exception("Error saving message: " . $e->getMessage());
        }
    }

    // mark messages as read
    public function markMessagesAsRead($storeId, $buyerId, $userId) {
        try {
            $query = "UPDATE chat_messages 
                     SET is_read = true
                     WHERE store_id = ? AND buyer_id = ? AND sender_id != ?";
            
            $stmt = $this->pdo->prepare($query);
            $stmt->execute([$storeId, $buyerId, $userId]);
            return $stmt->rowCount();
        } catch (PDOException $e) {
            throw new Exception("Error marking messages as read: " . $e->getMessage());
        }
    }

    // Delete chat room
    public function deleteChatRoom($storeId, $buyerId) {
        try {
            // delete all messages in the room
            $deleteMessagesQuery = "DELETE FROM chat_messages WHERE store_id = ? AND buyer_id = ?";
            $stmt = $this->pdo->prepare($deleteMessagesQuery);
            $stmt->execute([$storeId, $buyerId]);

            // delete the room
            $deleteRoomQuery = "DELETE FROM chat_room WHERE store_id = ? AND buyer_id = ?";
            $stmt = $this->pdo->prepare($deleteRoomQuery);
            $stmt->execute([$storeId, $buyerId]);

            return true;
        } catch (PDOException $e) {
            throw new Exception("Error deleting chat room: " . $e->getMessage());
        }
    }

    // Get chat room info with latest message
    public function getChatRoomInfo($storeId, $buyerId) {
        try {
            $query = "SELECT 
                cr.*,
                s.store_name,
                s.store_logo_path,
                u.name as buyer_name,
                seller.name as seller_name,
                (SELECT content FROM chat_messages 
                 WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id 
                 ORDER BY created_at DESC LIMIT 1) as last_message,
                (SELECT created_at FROM chat_messages 
                 WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id 
                 ORDER BY created_at DESC LIMIT 1) as last_message_time
            FROM chat_room cr
            JOIN store s ON cr.store_id = s.store_id
            JOIN \"user\" u ON cr.buyer_id = u.user_id
            JOIN \"user\" seller ON s.user_id = seller.user_id
            WHERE cr.store_id = ? AND cr.buyer_id = ?";

            $stmt = $this->pdo->prepare($query);
            $stmt->execute([$storeId, $buyerId]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            throw new Exception("Error getting chat room info: " . $e->getMessage());
        }
    }
}
?>
